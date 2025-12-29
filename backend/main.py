"""
Gatekeeper GenAI Portal - Backend API
FastAPI application with DLP scanning, Vertex AI integration, and BigQuery logging.
"""

import os
import json
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google.cloud import dlp_v2
from google.cloud import bigquery
from google import genai
from google.genai import types

# Initialize FastAPI app
app = FastAPI(
    title="Gatekeeper GenAI Portal",
    description="Secure GenAI API with DLP scanning and usage tracking",
    version="1.0.0"
)

# CORS Configuration - Allow frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration from environment
PROJECT_ID = os.getenv("GCP_PROJECT_ID", "your-project-id")
LOCATION = os.getenv("GCP_LOCATION", "us-central1")
BIGQUERY_DATASET = os.getenv("BIGQUERY_DATASET", "gatekeeper_logs")
BIGQUERY_TABLE = os.getenv("BIGQUERY_TABLE", "request_logs")

# Valid API keys (in production, use Secret Manager)
VALID_API_KEYS = {
    "team-marketing-key-123": "Marketing",
    "team-engineering-key-456": "Engineering",
    "team-sales-key-789": "Sales",
    "team-support-key-012": "Support",
}

# Cost estimation per 1000 tokens
COST_PER_1K_TOKENS = 0.0005

# Initialize clients (lazy loading)
dlp_client = None
bq_client = None


def get_dlp_client():
    global dlp_client
    if dlp_client is None:
        try:
            dlp_client = dlp_v2.DlpServiceClient()
        except Exception as e:
            print(f"Warning: Could not initialize DLP client: {e}")
    return dlp_client


def get_bq_client():
    global bq_client
    if bq_client is None:
        try:
            bq_client = bigquery.Client(project=PROJECT_ID)
        except Exception as e:
            print(f"Warning: Could not initialize BigQuery client: {e}")
    return bq_client


# Request/Response Models
class GenerateRequest(BaseModel):
    prompt: str
    max_tokens: Optional[int] = 1024


class GenerateResponse(BaseModel):
    response: str
    tokens_used: int
    team: str
    blocked: bool
    blocked_reason: Optional[str] = None


class StatsResponse(BaseModel):
    total_cost: float
    usage_by_team: list
    security_events: list
    total_requests: int
    blocked_requests: int


# DLP Info Types to detect
DLP_INFO_TYPES = [
    {"name": "CREDIT_CARD_NUMBER"},
    {"name": "EMAIL_ADDRESS"},
    {"name": "PHONE_NUMBER"},
    {"name": "US_SOCIAL_SECURITY_NUMBER"},
    {"name": "US_PASSPORT"},
]


def scan_for_pii(text: str) -> tuple[bool, list]:
    """
    Scan text for PII using Google Cloud DLP.
    Returns (has_pii, list of detected info types).
    """
    client = get_dlp_client()
    if client is None:
        # If DLP client not available, skip scanning (for local dev)
        return False, []
    
    try:
        parent = f"projects/{PROJECT_ID}"
        
        item = {"value": text}
        inspect_config = {
            "info_types": DLP_INFO_TYPES,
            "min_likelihood": dlp_v2.Likelihood.LIKELY,
        }
        
        response = client.inspect_content(
            request={
                "parent": parent,
                "inspect_config": inspect_config,
                "item": item,
            }
        )
        
        findings = response.result.findings
        if findings:
            detected_types = list(set([f.info_type.name for f in findings]))
            return True, detected_types
        
        return False, []
    except Exception as e:
        print(f"DLP scan error: {e}")
        return False, []


def call_vertex_ai(prompt: str, max_tokens: int) -> tuple[str, int]:
    """
    Call Vertex AI Gemini model to generate response using new google-genai SDK.
    Returns (response_text, tokens_used).
    """
    try:
        # Initialize the new Gen AI client
        os.environ["GOOGLE_CLOUD_PROJECT"] = PROJECT_ID
        os.environ["GOOGLE_CLOUD_LOCATION"] = LOCATION
        
        client = genai.Client(
            http_options=types.HttpOptions(api_version="v1")
        )
        
        # Generate content using the new SDK
        response = client.models.generate_content(
            model="gemini-2.0-flash-001",
            contents=prompt,
            config={
                "max_output_tokens": max_tokens,
                "temperature": 0.7,
            }
        )
        
        # Estimate tokens (simplified)
        response_text = response.text
        tokens_used = len(prompt.split()) + len(response_text.split())
        
        return response_text, tokens_used
    except Exception as e:
        print(f"Vertex AI error: {e}")
        # Return mock response for development
        return f"[Mock Response] This is a simulated response for: {prompt[:50]}...", 150


def log_to_bigquery(team: str, tokens: int, blocked: bool, blocked_types: list):
    """Log request to BigQuery for analytics."""
    client = get_bq_client()
    if client is None:
        print("BigQuery client not available, skipping log")
        return
    
    try:
        table_id = f"{PROJECT_ID}.{BIGQUERY_DATASET}.{BIGQUERY_TABLE}"
        
        rows_to_insert = [{
            "timestamp": datetime.utcnow().isoformat(),
            "team": team,
            "tokens_used": tokens,
            "blocked": blocked,
            "blocked_types": json.dumps(blocked_types),
            "cost": (tokens / 1000) * COST_PER_1K_TOKENS,
        }]
        
        errors = client.insert_rows_json(table_id, rows_to_insert)
        if errors:
            print(f"BigQuery insert errors: {errors}")
    except Exception as e:
        print(f"BigQuery logging error: {e}")


@app.get("/")
async def root():
    """Health check endpoint."""
    return {"status": "healthy", "service": "Gatekeeper GenAI Portal"}


@app.post("/generate", response_model=GenerateResponse)
async def generate(
    request: GenerateRequest,
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """
    Generate AI response with security checks.
    1. Validate API Key
    2. Scan for PII with DLP
    3. Call Vertex AI
    4. Log to BigQuery
    """
    # Step 1: Validate API Key
    if x_api_key not in VALID_API_KEYS:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    team = VALID_API_KEYS[x_api_key]
    
    # Step 2: DLP Scan
    has_pii, detected_types = scan_for_pii(request.prompt)
    
    if has_pii:
        # Log blocked request
        log_to_bigquery(team, 0, True, detected_types)
        
        return GenerateResponse(
            response="",
            tokens_used=0,
            team=team,
            blocked=True,
            blocked_reason=f"Sensitive data detected: {', '.join(detected_types)}"
        )
    
    # Step 3: Call Vertex AI
    response_text, tokens_used = call_vertex_ai(request.prompt, request.max_tokens)
    
    # Step 4: Log successful request
    log_to_bigquery(team, tokens_used, False, [])
    
    return GenerateResponse(
        response=response_text,
        tokens_used=tokens_used,
        team=team,
        blocked=False
    )


@app.get("/stats", response_model=StatsResponse)
async def get_stats():
    """
    Get aggregated statistics for the dashboard.
    Returns: total_cost, usage_by_team, security_events
    """
    client = get_bq_client()
    
    # Default mock data for development/demo
    mock_data = {
        "total_cost": 47.82,
        "usage_by_team": [
            {"team": "Marketing", "tokens": 15420},
            {"team": "Engineering", "tokens": 28750},
            {"team": "Sales", "tokens": 9830},
            {"team": "Support", "tokens": 12450},
        ],
        "security_events": [
            {"type": "CREDIT_CARD_NUMBER", "count": 12},
            {"type": "EMAIL_ADDRESS", "count": 8},
            {"type": "PHONE_NUMBER", "count": 5},
            {"type": "US_SOCIAL_SECURITY_NUMBER", "count": 3},
        ],
        "total_requests": 1847,
        "blocked_requests": 28,
    }
    
    if client is None:
        return StatsResponse(**mock_data)
    
    try:
        # Query for usage by team
        usage_query = f"""
            SELECT team, SUM(tokens_used) as tokens
            FROM `{PROJECT_ID}.{BIGQUERY_DATASET}.{BIGQUERY_TABLE}`
            WHERE blocked = false
            GROUP BY team
            ORDER BY tokens DESC
        """
        
        # Query for total cost
        cost_query = f"""
            SELECT SUM(cost) as total_cost
            FROM `{PROJECT_ID}.{BIGQUERY_DATASET}.{BIGQUERY_TABLE}`
        """
        
        # Query for security events
        security_query = f"""
            SELECT blocked_types, COUNT(*) as count
            FROM `{PROJECT_ID}.{BIGQUERY_DATASET}.{BIGQUERY_TABLE}`
            WHERE blocked = true
            GROUP BY blocked_types
        """
        
        # Query for request counts
        counts_query = f"""
            SELECT 
                COUNT(*) as total_requests,
                COUNTIF(blocked = true) as blocked_requests
            FROM `{PROJECT_ID}.{BIGQUERY_DATASET}.{BIGQUERY_TABLE}`
        """
        
        # Execute queries
        usage_results = list(client.query(usage_query).result())
        cost_results = list(client.query(cost_query).result())
        security_results = list(client.query(security_query).result())
        counts_results = list(client.query(counts_query).result())
        
        # Process usage by team
        usage_by_team = [
            {"team": row.team, "tokens": row.tokens}
            for row in usage_results
        ]
        
        # Process security events
        security_events = []
        for row in security_results:
            types = json.loads(row.blocked_types) if row.blocked_types else []
            for t in types:
                existing = next((e for e in security_events if e["type"] == t), None)
                if existing:
                    existing["count"] += row.count
                else:
                    security_events.append({"type": t, "count": row.count})
        
        # Get totals
        total_cost = cost_results[0].total_cost if cost_results else 0.0
        total_requests = counts_results[0].total_requests if counts_results else 0
        blocked_requests = counts_results[0].blocked_requests if counts_results else 0
        
        return StatsResponse(
            total_cost=total_cost or 0.0,
            usage_by_team=usage_by_team if usage_by_team else mock_data["usage_by_team"],
            security_events=security_events if security_events else mock_data["security_events"],
            total_requests=total_requests,
            blocked_requests=blocked_requests,
        )
        
    except Exception as e:
        print(f"BigQuery stats error: {e}")
        return StatsResponse(**mock_data)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
