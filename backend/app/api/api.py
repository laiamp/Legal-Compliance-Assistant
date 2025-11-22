from fastapi import APIRouter
from .endpoints.iso_auditor import analyze_code
from .endpoints import iso_auditor

api_router = APIRouter()

# Root endpoint
@api_router.get("/")
async def root():
    """Root endpoint that provides API information."""

    api_info = {
        "message": "Welcome to Synopsis API",
        "service": 'Legal',
        "endpoints": {
            "iso_auditor": "/analyze_code/",
        },
    }

    return api_info

# Include all endpoint routers
api_router.include_router(iso_auditor.router, prefix="/analyze_code", tags=["analyze_code"], include_in_schema=True)