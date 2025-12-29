variable "project_id" {
  description = "GCP Project ID"
  type        = string
}

variable "region" {
  description = "GCP Region for deployment"
  type        = string
  default     = "us-central1"
}

variable "backend_image" {
  description = "Docker image URL for backend service"
  type        = string
}

variable "frontend_image" {
  description = "Docker image URL for frontend service"
  type        = string
}

variable "backend_service_name" {
  description = "Name of the backend Cloud Run service"
  type        = string
  default     = "gatekeeper-backend"
}

variable "frontend_service_name" {
  description = "Name of the frontend Cloud Run service"
  type        = string
  default     = "gatekeeper-frontend"
}

variable "bigquery_dataset" {
  description = "BigQuery dataset name for logs"
  type        = string
  default     = "gatekeeper_logs"
}

variable "bigquery_table" {
  description = "BigQuery table name for request logs"
  type        = string
  default     = "request_logs"
}
