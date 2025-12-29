# Gatekeeper - Secure GenAI Portal

A full-stack GenAI security gateway with real-time dashboard for monitoring AI usage, costs, and blocked security threats.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Google Cloud Run                         │
├────────────────────────────┬────────────────────────────────────┤
│   Frontend (Next.js)       │        Backend (FastAPI)           │
│   - Dashboard UI           │        - /generate endpoint        │
│   - Token Usage Charts     │        - /stats endpoint           │
│   - Security Events        │        - DLP Scanning              │
│                            │        - Vertex AI Integration     │
└────────────────────────────┴────────────────────────────────────┘
                                           │
                    ┌──────────────────────┼──────────────────────┐
                    │                      │                      │
               ┌────▼────┐           ┌─────▼─────┐         ┌──────▼──────┐
               │ BigQuery│           │ Cloud DLP │         │ Vertex AI   │
               │  Logs   │           │  Scanning │         │ Gemini      │
               └─────────┘           └───────────┘         └─────────────┘
```

## Project Structure

```
├── backend/               # Python FastAPI Backend
│   ├── main.py           # API endpoints
│   ├── requirements.txt  # Python dependencies
│   └── Dockerfile        # Container config
├── frontend/             # Next.js Frontend
│   ├── pages/            # Next.js pages
│   ├── components/       # React components
│   ├── styles/           # CSS styles
│   └── Dockerfile        # Container config
└── terraform/            # Infrastructure as Code
    ├── provider.tf       # GCP provider
    ├── variables.tf      # Input variables
    ├── apienable.tf      # API enablement
    ├── iam.tf            # Service accounts
    ├── cloudrun.tf       # Cloud Run services
    ├── bigquery.tf       # BigQuery resources
    └── outputs.tf        # Output values
```

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- GCP account with billing enabled
- Terraform 1.0+

### Local Development

**Backend:**
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8080
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

### Deploy to GCP

1. **Build and push Docker images:**
```bash
# Backend
cd backend
gcloud builds submit --tag gcr.io/PROJECT_ID/gatekeeper-backend

# Frontend
cd frontend
gcloud builds submit --tag gcr.io/PROJECT_ID/gatekeeper-frontend \
  --build-arg NEXT_PUBLIC_API_URL=https://your-backend-url
```

2. **Deploy with Terraform:**
```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars with your values
terraform init
terraform apply
```

## API Endpoints

| Method | Endpoint    | Description                    |
|--------|-------------|--------------------------------|
| GET    | /           | Health check                   |
| POST   | /generate   | Generate AI response with DLP  |
| GET    | /stats      | Dashboard statistics           |

## Environment Variables

### Backend
| Variable         | Description              | Default         |
|------------------|--------------------------|-----------------|
| GCP_PROJECT_ID   | GCP Project ID           | -               |
| GCP_LOCATION     | GCP Region               | us-central1     |
| BIGQUERY_DATASET | Dataset name             | gatekeeper_logs |
| BIGQUERY_TABLE   | Table name               | request_logs    |

### Frontend
| Variable            | Description    | Default              |
|---------------------|----------------|----------------------|
| NEXT_PUBLIC_API_URL | Backend URL    | http://localhost:8080|

## License

MIT
