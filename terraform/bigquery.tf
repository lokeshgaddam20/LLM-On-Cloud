# BigQuery Dataset and Table for Gatekeeper Logs

resource "google_bigquery_dataset" "gatekeeper_logs" {
  dataset_id    = var.bigquery_dataset
  project       = var.project_id
  location      = var.region
  friendly_name = "Gatekeeper Logs"
  description   = "Dataset for storing Gatekeeper GenAI Portal request logs"

  delete_contents_on_destroy = false

  depends_on = [google_project_service.bigquery]
}

resource "google_bigquery_table" "request_logs" {
  dataset_id          = google_bigquery_dataset.gatekeeper_logs.dataset_id
  table_id            = var.bigquery_table
  project             = var.project_id
  deletion_protection = false

  schema = jsonencode([
    {
      name = "timestamp"
      type = "TIMESTAMP"
      mode = "REQUIRED"
      description = "Request timestamp"
    },
    {
      name = "team"
      type = "STRING"
      mode = "REQUIRED"
      description = "Team that made the request"
    },
    {
      name = "tokens_used"
      type = "INTEGER"
      mode = "REQUIRED"
      description = "Number of tokens used"
    },
    {
      name = "blocked"
      type = "BOOLEAN"
      mode = "REQUIRED"
      description = "Whether the request was blocked"
    },
    {
      name = "blocked_types"
      type = "STRING"
      mode = "NULLABLE"
      description = "JSON array of blocked info types"
    },
    {
      name = "cost"
      type = "FLOAT"
      mode = "REQUIRED"
      description = "Estimated cost of the request"
    }
  ])

  depends_on = [google_bigquery_dataset.gatekeeper_logs]
}
