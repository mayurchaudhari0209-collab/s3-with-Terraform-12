# Optional add-on: host the frontend on AWS Amplify, managed by Terraform.
#
# Drop this file into the project root and run `terraform apply` again.
# You will get an `amplify_url` output — that is your website.
#
# How it works: Terraform creates the Amplify app + branch, zips the
# frontend/ folder, and a one-time local script pushes that zip to
# Amplify using the AWS CLI (so the machine running Terraform needs
# the AWS CLI installed and configured — an EC2 instance with an
# instance role or `aws configure` works fine).

data "archive_file" "frontend" {
  type        = "zip"
  source_dir  = "${path.module}/frontend"
  output_path = "${path.module}/build/frontend.zip"
}

resource "aws_amplify_app" "frontend" {
  name = "${local.name_prefix}-web"

  tags = local.common_tags
}

resource "aws_amplify_branch" "main" {
  app_id      = aws_amplify_app.frontend.id
  branch_name = "main"
  stage       = "PRODUCTION"

  tags = local.common_tags
}

resource "null_resource" "amplify_deploy" {
  triggers = {
    zip_hash = data.archive_file.frontend.output_base64sha256
    app_id   = aws_amplify_app.frontend.id
    branch   = aws_amplify_branch.main.branch_name
  }

  provisioner "local-exec" {
    interpreter = ["bash", "-c"]
    command     = <<-EOT
      set -e
      APP_ID="${aws_amplify_app.frontend.id}"
      BRANCH="${aws_amplify_branch.main.branch_name}"
      REGION="${var.aws_region}"
      RESP=$(aws amplify create-deployment --app-id "$APP_ID" --branch-name "$BRANCH" --region "$REGION" --output json)
      JOB_ID=$(echo "$RESP" | python3 -c "import sys, json; print(json.load(sys.stdin)['jobId'])")
      UPLOAD_URL=$(echo "$RESP" | python3 -c "import sys, json; print(json.load(sys.stdin)['zipUploadUrl'])")
      curl -s -T "${data.archive_file.frontend.output_path}" "$UPLOAD_URL"
      aws amplify start-deployment --app-id "$APP_ID" --branch-name "$BRANCH" --job-id "$JOB_ID" --region "$REGION" > /dev/null
      echo "Amplify deployment started (job $JOB_ID). It goes live in about a minute."
    EOT
  }

  depends_on = [aws_amplify_branch.main]
}

output "amplify_url" {
  description = "Your public website on Amplify."
  value       = "https://${aws_amplify_branch.main.branch_name}.${aws_amplify_app.frontend.default_domain}"
}
