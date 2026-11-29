variable "aws_region" {
  description = "AWS region for Lambda, API Gateway and DynamoDB."
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name used in resource names and tags."
  type        = string
  default     = "cloud-fun-facts"

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$", var.project_name))
    error_message = "Use 3-32 lowercase letters, numbers and hyphens. Start and end with a letter or number."
  }
}

variable "environment" {
  description = "Deployment environment name."
  type        = string
  default     = "prod"
}

variable "bedrock_model_id" {
  description = "Bedrock model used for the witty (GenAI) version. Model access must be enabled in the Bedrock console; if the call fails, the API falls back to the plain fact."
  type        = string
  default     = "anthropic.claude-3-haiku-20240307-v1:0"
}

variable "extra_tags" {
  description = "Extra tags added to every resource."
  type        = map(string)
  default     = {}
}
