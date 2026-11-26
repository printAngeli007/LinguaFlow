variable "aws_region" {
  type    = string
  default = "eu-central-1"
}

variable "project_name" {
  type    = string
  default = "linguaflow"
}

variable "s3_bucket_name" {
  type        = string
  description = "Globally unique private bucket name."
}

variable "vpc_id" {
  type        = string
  description = "Existing VPC ID."
}

variable "private_subnet_ids" {
  type        = list(string)
  description = "Private subnet IDs across at least two Availability Zones."
}

variable "database_allowed_cidrs" {
  type        = list(string)
  description = "Trusted backend subnet CIDRs only; never 0.0.0.0/0."
}

variable "db_instance_class" {
  type    = string
  default = "db.t3.micro"
}

variable "db_name" {
  type    = string
  default = "linguaflow"
}

variable "db_username" {
  type    = string
  default = "linguaflowadmin"
}

variable "db_password" {
  type      = string
  sensitive = true
}
