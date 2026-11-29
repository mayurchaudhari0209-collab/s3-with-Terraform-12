"""Cloud Fun Facts API — one Lambda, three versions of the project.

Routes (API Gateway HTTP API, payload format 2.0):
  GET /fact?mode=basic   -> 1.2 Basic version: a random fact from facts.json
  GET /fact?mode=db      -> 1.3 Database version: a random fact from DynamoDB
  GET /fact?mode=witty   -> 1.4 GenAI version: Bedrock rewrites a fact wittily
  GET /fact/basic | /fact/db | /fact/witty   (path style works too)

Every mode falls back gracefully: if DynamoDB or Bedrock is unavailable,
the caller still gets a fact, with "fallback": true in the response.
"""

import json
import os
import random

import boto3
from botocore.exceptions import BotoCoreError, ClientError

TABLE_NAME = os.environ.get("TABLE_NAME", "")
BEDROCK_MODEL_ID = os.environ.get(
    "BEDROCK_MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0"
)

with open(os.path.join(os.path.dirname(__file__), "facts.json")) as f:
    LOCAL_FACTS = json.load(f)

_dynamodb = None
_bedrock = None


def dynamodb_table():
    global _dynamodb
    if _dynamodb is None:
        _dynamodb = boto3.resource("dynamodb").Table(TABLE_NAME)
    return _dynamodb


def bedrock_client():
    global _bedrock
    if _bedrock is None:
        _bedrock = boto3.client("bedrock-runtime")
    return _bedrock


def random_local_fact():
    return random.choice(LOCAL_FACTS)


def random_db_fact():
    """Scan the facts table and pick one at random."""
    table = dynamodb_table()
    items = []
    scan_kwargs = {}
    while True:
        response = table.scan(**scan_kwargs)
        items.extend(response.get("Items", []))
        if "LastEvaluatedKey" not in response:
            break
        scan_kwargs["ExclusiveStartKey"] = response["LastEvaluatedKey"]
    if not items:
        raise ValueError("facts table is empty")
    return random.choice(items)["fact"]


def make_witty(fact):
    """Ask Bedrock to rewrite the fact in a witty one-liner style."""
    prompt = (
        "Rewrite this cloud computing fun fact as a short, witty one-liner. "
        "Keep it under 40 words, keep it true, and do not add quotes or "
        f"commentary:\n\n{fact}"
    )
    response = bedrock_client().invoke_model(
        modelId=BEDROCK_MODEL_ID,
        body=json.dumps(
            {
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 120,
                "messages": [{"role": "user", "content": prompt}],
            }
        ),
    )
    result = json.loads(response["body"].read())
    return result["content"][0]["text"].strip()


def get_fact(mode):
    """Return (fact_text, source, fallback_used)."""
    if mode == "db":
        try:
            return random_db_fact(), "dynamodb", False
        except (BotoCoreError, ClientError, ValueError, KeyError):
            return random_local_fact(), "dynamodb", True

    if mode == "witty":
        try:
            base = random_db_fact()
        except (BotoCoreError, ClientError, ValueError, KeyError):
            base = random_local_fact()
        try:
            return make_witty(base), "bedrock", False
        except (BotoCoreError, ClientError, KeyError, IndexError, ValueError):
            return base, "bedrock", True

    return random_local_fact(), "lambda", False


def respond(status, payload):
    return {
        "statusCode": status,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET,OPTIONS",
            "Access-Control-Allow-Headers": "*",
        },
        "body": json.dumps(payload),
    }


def lambda_handler(event, context):
    path = event.get("rawPath", "/fact")
    params = event.get("queryStringParameters") or {}

    mode = params.get("mode", "")
    if not mode and "/fact/" in path:
        mode = path.rsplit("/", 1)[-1]
    mode = mode.lower()
    if mode not in ("basic", "db", "witty"):
        mode = "basic"

    fact, source, fallback = get_fact(mode)
    return respond(
        200,
        {"fact": fact, "mode": mode, "source": source, "fallback": fallback},
    )
