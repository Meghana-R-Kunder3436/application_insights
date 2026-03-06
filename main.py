from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from instrumentation import request_counter
from prometheus_client import make_asgi_app
from collections import defaultdict
from pathlib import Path

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Track request statistics
request_counts = defaultdict(int)
error_counts = 0

# Prometheus endpoint
metrics_app = make_asgi_app()
app.mount("/metrics", metrics_app)

# API Endpoints
@app.get("/")
def home():
    global request_counts, error_counts
    request_counter.add(1)
    request_counts["/"] += 1
    return {"message": "Local Application Insights Simulation Running"}


@app.get("/feedback")
def feedback():
    global request_counts
    request_counter.add(1)
    request_counts["/feedback"] += 1
    return {"status": "feedback captured"}


@app.get("/error")
def error():
    global error_counts
    error_counts += 1
    # Generate error for testing
    return {"msg": "this will never execute"}


@app.get("/api/stats")
def get_stats():
    """Get current statistics for the dashboard"""
    total = sum(request_counts.values())
    return {
        "total_requests": total,
        "errors": error_counts,
        "requests_by_endpoint": dict(request_counts)
    }


# Serve frontend static files
frontend_path = Path(__file__).parent / "frontend"

@app.get("/dashboard")
def dashboard():
    """Serve the dashboard HTML"""
    return FileResponse(frontend_path / "index.html")


# Mount static files
if frontend_path.exists():
    app.mount("/static", StaticFiles(directory=str(frontend_path)), name="static")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)