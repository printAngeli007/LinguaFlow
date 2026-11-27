terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.73" }
  }
}
provider "aws" { region = var.aws_region }

resource "aws_ecr_repository" "backend" {
  name                 = "${var.project_name}-backend"
  image_tag_mutability = "MUTABLE"
  image_scanning_configuration { scan_on_push = true }
}
resource "aws_ecr_repository" "frontend" {
  name                 = "${var.project_name}-frontend"
  image_tag_mutability = "MUTABLE"
  image_scanning_configuration { scan_on_push = true }
}
resource "aws_s3_bucket" "learning_files" { bucket = var.s3_bucket_name }
resource "aws_s3_bucket_public_access_block" "learning_files" {
  bucket                  = aws_s3_bucket.learning_files.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "learning_files" {
  bucket = aws_s3_bucket.learning_files.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "learning_files" {
  bucket = aws_s3_bucket.learning_files.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_iam_policy" "learning_files_access" {
  name        = "${var.project_name}-s3-learning-files"
  description = "Least-privilege object access for the LinguaFlow application task role."
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:ListBucket"]
        Resource = aws_s3_bucket.learning_files.arn
      },
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
        Resource = "${aws_s3_bucket.learning_files.arn}/*"
      }
    ]
  })
}

resource "aws_security_group" "database" {
  name        = "${var.project_name}-postgres"
  description = "PostgreSQL ingress from trusted backend network only"
  vpc_id      = var.vpc_id
  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = var.database_allowed_cidrs
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
resource "aws_db_subnet_group" "database" {
  name       = "${var.project_name}-db-subnets"
  subnet_ids = var.private_subnet_ids
}
resource "aws_db_instance" "postgres" {
  identifier              = "${var.project_name}-postgres"
  engine                  = "postgres"
  instance_class          = var.db_instance_class
  allocated_storage       = 20
  storage_type            = "gp3"
  db_name                 = var.db_name
  username                = var.db_username
  password                = var.db_password
  db_subnet_group_name    = aws_db_subnet_group.database.name
  vpc_security_group_ids  = [aws_security_group.database.id]
  publicly_accessible     = false
  storage_encrypted       = true
  backup_retention_period = 1
  skip_final_snapshot     = true
  deletion_protection     = false
}
output "backend_ecr_repository_url" { value = aws_ecr_repository.backend.repository_url }
output "frontend_ecr_repository_url" { value = aws_ecr_repository.frontend.repository_url }
output "s3_bucket_name" { value = aws_s3_bucket.learning_files.bucket }
output "rds_endpoint" { value = aws_db_instance.postgres.address }

output "s3_access_policy_arn" { value = aws_iam_policy.learning_files_access.arn }
