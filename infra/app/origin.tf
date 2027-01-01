resource "random_password" "origin_secret" {
  count = local.frontend_enabled ? 1 : 0

  length  = 48
  special = false
}

resource "aws_ssm_parameter" "origin_secret" {
  count = local.frontend_enabled ? 1 : 0

  name        = "/${var.project}/origin-secret"
  description = "Header CloudFront sends to the ${var.project} API"
  type        = "SecureString"
  value       = random_password.origin_secret[0].result
}

resource "aws_iam_role_policy" "read_origin_secret" {
  count = local.frontend_enabled ? 1 : 0

  name = "read-origin-secret"
  role = aws_iam_role.instance.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "ssm:GetParameter"
      Resource = aws_ssm_parameter.origin_secret[0].arn
    }]
  })
}
