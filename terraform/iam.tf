# IAM Configuration for Gatekeeper Services

# Service Account for Backend
resource "google_service_account" "backend" {
  account_id   = "gatekeeper-backend-sa"
  display_name = "Gatekeeper Backend Service Account"
  project      = var.project_id
}

# Service Account for Frontend
resource "google_service_account" "frontend" {
  account_id   = "gatekeeper-frontend-sa"
  display_name = "Gatekeeper Frontend Service Account"
  project      = var.project_id
}

# Grant Backend permissions for Vertex AI
resource "google_project_iam_member" "backend_aiplatform" {
  project = var.project_id
  role    = "roles/aiplatform.user"
  member  = "serviceAccount:${google_service_account.backend.email}"
}

# Grant Backend permissions for DLP
resource "google_project_iam_member" "backend_dlp" {
  project = var.project_id
  role    = "roles/dlp.user"
  member  = "serviceAccount:${google_service_account.backend.email}"
}

# Grant Backend permissions for BigQuery
resource "google_project_iam_member" "backend_bigquery_data" {
  project = var.project_id
  role    = "roles/bigquery.dataEditor"
  member  = "serviceAccount:${google_service_account.backend.email}"
}

resource "google_project_iam_member" "backend_bigquery_job" {
  project = var.project_id
  role    = "roles/bigquery.jobUser"
  member  = "serviceAccount:${google_service_account.backend.email}"
}
