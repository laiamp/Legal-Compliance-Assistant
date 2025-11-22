from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import legal_qa, code_analysis

app = FastAPI(title="GDPR Compliance Assistant")

# CORS para la extensión VS Code
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(legal_qa.router, prefix="/api/legal")
app.include_router(code_analysis.router, prefix="/api/code")