# Outputs for Gatekeeper Infrastructure

output "backend_url" {
  description = "URL of the backend Cloud Run service"
  value       = google_cloud_run_v2_service.backend.uri
}

output "frontend_url" {
  description = "URL of the frontend Cloud Run service"
  value       = google_cloud_run_v2_service.frontend.uri
}

output "backend_service_account" {
  description = "Email of the backend service account"
  value       = google_service_account.backend.email
}

output "frontend_service_account" {
  description = "Email of the frontend service account"
  value       = google_service_account.frontend.email
}

output "bigquery_dataset" {
  description = "BigQuery dataset ID"
  value       = google_bigquery_dataset.gatekeeper_logs.dataset_id
}

output "bigquery_table" {
  description = "BigQuery table ID"
  value       = google_bigquery_table.request_logs.table_id
}
