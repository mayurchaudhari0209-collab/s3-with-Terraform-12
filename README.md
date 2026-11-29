# Cloud Fun Facts — Lambda Capsule Machine

A playful, interactive fun-facts page powered by serverless AWS and deployed with Terraform. Spin the capsule machine, crack a capsule, get a cloud fact.

## The three versions (all in one project)

| Version | How it works | Try it |
|---|---|---|
| **1.2 Basic** — Lambda + API Gateway | Lambda returns a random fact from its built-in `facts.json` | `GET /fact?mode=basic` |
| **1.3 Database** — DynamoDB + Lambda | Facts live in a DynamoDB table (seeded by Terraform from the same `facts.json`); Lambda scans and picks one | `GET /fact?mode=db` |
| **1.4 GenAI** — Bedrock | Lambda takes a fact and asks Amazon Bedrock to rewrite it as a witty one-liner | `GET /fact?mode=witty` |
| **1.5 Frontend** — Amplify | The capsule-machine page in `frontend/`, hosted on AWS Amplify | See below |

Every mode falls back gracefully: if DynamoDB or Bedrock is unavailable, you still get a fact (with `"fallback": true` in the JSON).

## Architecture

```
Browser ──► Amplify (frontend/) ──► API Gateway (HTTP API)
                                        │
                                        ▼
                              Lambda (handler.py)
                               ├─ basic ─► facts.json
                               ├─ db ─────► DynamoDB table
                               └─ witty ──► Amazon Bedrock
```

## Deploy the backend

Prerequisites: AWS account + AWS CLI configured (`aws configure`), Terraform 1.5+.

```bash
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform plan
terraform apply
```

Terraform prints an `api_url` output and ready-to-click `try_it` links for all three modes.

## Connect the frontend

1. Open `frontend/config.js` and paste the `api_url` output (no trailing slash).
2. Host it on **AWS Amplify**: Amplify Console → New app → Host web app → connect this repo (the included `amplify.yml` publishes the `frontend/` folder as-is). Or drag-and-drop deploy the `frontend/` folder.
3. No build step — it is plain HTML/CSS/JS. You can also just open `frontend/index.html` locally; without an API URL it runs in demo mode with built-in facts.

## Bedrock note

The witty version needs model access enabled: Bedrock console → Model access → enable the model in `bedrock_model_id` (default: Claude 3 Haiku). Until then, witty mode quietly falls back to plain facts.

## Secrets in the page

- 🌟 **Golden capsule** — roughly 1 in 10 spins drops a rare golden fact.
- ☁️ Type **`cloud`** anywhere — capsule rain.
- 🌇 Click the **sun** — sunset mode.
- 🫧 Double-click the **dome** — all capsules bounce.
- ⌨️ Press **Space** — spin without reaching for the mouse.
- Your discovered-facts count is saved in the browser.

## Add your own facts

Edit `lambda/facts.json`, then run `terraform apply` again — DynamoDB is re-seeded and the Lambda is redeployed from the same file.

## Clean up (1.6)

```bash
terraform destroy
```

Also delete the Amplify app from the Amplify console if you created one.

## Notes

- The API is public by design (it serves fun facts). Do not put anything sensitive behind it.
- DynamoDB is pay-per-request, Lambda and API Gateway are pay-per-use — an idle project costs effectively nothing.
