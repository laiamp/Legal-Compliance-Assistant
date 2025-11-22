from fastapi import APIRouter
from app.models.code_analysis import CodeAnalysisExpert

router = APIRouter()
code_expert = CodeAnalysisExpert(gdpr_knowledge={}, company_policy={})

@router.post("/analyze")
async def analyze_code_snippet(request: dict):
    code = request["code"]
    language = request.get("language", "auto")
    
    issues = code_expert.analyze_code(code, language)
    return {"issues": issues, "compliance_score": self._calculate_score(issues)}