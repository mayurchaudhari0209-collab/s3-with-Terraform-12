output "api_url" {
  description = "Base URL of the Fun Facts API. Paste this into frontend/config.js, e.g. https://abc123.execute-api.us-east-1.amazonaws.com"
  value       = aws_apigatewayv2_api.http.api_endpoint
}

output "try_it" {
  description = "Example calls for the three versions."
  value = {
    basic = "${aws_apigatewayv2_api.http.api_endpoint}/fact?mode=basic"
    db    = "${aws_apigatewayv2_api.http.api_endpoint}/fact?mode=db"
    witty = "${aws_apigatewayv2_api.http.api_endpoint}/fact?mode=witty"
  }
}

output "lambda_function" {
  description = "Name of the Lambda function serving the facts."
  value       = aws_lambda_function.fun_facts.function_name
}

output "facts_table" {
  description = "Name of the DynamoDB table holding the facts."
  value       = aws_dynamodb_table.facts.name
}
