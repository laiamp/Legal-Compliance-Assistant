from fastapi import APIRouter, HTTPException
from app.models.legal_qa import LegalQAExpert

router = APIRouter()
legal_expert = LegalQAExpert("vector_store_path")

@router.post("/ask")
async def ask_legal_question(question: dict):
    try:
        response = await legal_expert.answer_legal_question(question["query"])
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/analyze-policy")
async def analyze_privacy_policy(policy_text: str):
    # Análisis de políticas de privacidad
    pass