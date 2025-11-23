from fastapi import APIRouter
from .endpoints import analyze_code, ingest, create_report

api_router = APIRouter()

@api_router.get("/")
async def root():
    """Root endpoint that provides API information."""

    api_info = {
        "message": "Welcome to Legal Compliance Assistant API",
        "endpoints": {
            "analyze_code": "/analyze_code/",
            "ingest": "/ingest/",
        },
    }

    return api_info

api_router.include_router(analyze_code.router, prefix="/analyze_code", tags=["analyze_code"], include_in_schema=True)
api_router.include_router(ingest.router, prefix="/ingest", tags=["ingest"], include_in_schema=True)
api_router.include_router(create_report.router, prefix="/create_report", tags=["create_report"], include_in_schema=True)