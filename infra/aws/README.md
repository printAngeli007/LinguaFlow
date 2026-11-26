# AWS deployment starter

Terraform creates ECR repositories (backend/frontend), a private S3 bucket, a PostgreSQL security group, DB subnet group and RDS PostgreSQL instance.

## Requirements
- AWS account with MFA and a budget alert.
- AWS CLI configured locally (`aws configure`).
- Terraform 1.5+.
- Existing VPC and private subnet IDs from at least two Availability Zones.
- Review all resource prices before applying.

## Run
1. Copy `terraform.tfvars.example` to `terraform.tfvars`.
2. Set unique bucket name, VPC, private subnet IDs, trusted DB CIDR(s) and strong DB password.
3. Run:
```bash
terraform init
terraform fmt
terraform validate
terraform plan -var-file=terraform.tfvars
terraform apply -var-file=terraform.tfvars
```
Never commit `terraform.tfvars`, state files, passwords or AWS credentials.

## Host the application
After ECR repositories exist:
1. Build and push backend and frontend images to ECR.
2. Create ECS Fargate services behind an Application Load Balancer, or use AWS App Runner.
3. Inject Django/PostgreSQL credentials through AWS Secrets Manager.
4. Attach an IAM policy granting the backend only the required S3 object permissions.
5. Enable HTTPS, health checks and restrictive security groups.

This Terraform starter does not automatically create ECS/App Runner services or publish the application. It prepares core AWS resources; an AWS account and deployment-specific networking decisions are still required.
