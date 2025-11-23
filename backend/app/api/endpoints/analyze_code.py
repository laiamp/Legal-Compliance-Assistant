import os
import json
from typing import List, Dict
from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pathlib import Path
from llama_index.core import StorageContext, load_index_from_storage
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.llms.together import TogetherLLM
from llama_index.core.prompts import PromptTemplate
import logging

load_dotenv()

TOGETHER_API_KEY = os.getenv("TOGETHER_API_KEY", "tgp_v1_AlvMaIy2MTblgj22NvyE4h8ywo5iF70w1S7w3nt-VuA")
STORAGE_DIR = Path("../storage")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("analyzer")

class CodeRequest(BaseModel):
    code: str

router = APIRouter()

@router.post("/", response_model=List[Dict])
def analyze_code(request: CodeRequest) -> List[Dict]:
    if not TOGETHER_API_KEY:
        logger.error("TOGETHER_API_KEY not set")
        raise HTTPException(status_code=500, detail="Server misconfiguration: missing API key")

    try:
        if not (STORAGE_DIR / "docstore.json").exists():
            logger.warning("No vector index found")
            return []
        
        logger.info("Loading vector index...")
        embed_model = HuggingFaceEmbedding(model_name="sentence-transformers/all-MiniLM-L6-v2")
        storage_context = StorageContext.from_defaults(persist_dir=str(STORAGE_DIR))
        index = load_index_from_storage(storage_context, embed_model=embed_model)
        
        llm = TogetherLLM(
            model="meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo",
            api_key=TOGETHER_API_KEY,
            temperature=0.0
        )
        
        qa_prompt = (
            "Context from legal/policy documents:\n"
            "---------------------\n"
            "{context_str}\n"
            "---------------------\n"
            "You are a compliance analyst. Analyze the code below for legal and security violations.\n\n"
            "CRITICAL INSTRUCTIONS:\n"
            "1. Return ONLY valid JSON: {{ \"violations\": [...] }}\n"
            "2. Each violation MUST have ALL these fields:\n"
            "   - start_line (int): First line number of violation\n"
            "   - end_line (int): Last line number of violation\n"
            "   - code_snippet (str): The problematic code\n"
            "   - rule_id (str): Short ID (e.g., 'SQL_INJECTION', 'GDPR_LEAK')\n"
            "   - iso_ref (str): ISO standard reference (e.g., 'ISO 27001:2013 A.9.4.1')\n"
            "   - policy_ref (str): Policy/regulation (e.g., 'GDPR Article 32')\n"
            "   - fix (str): Human-readable fix explanation\n"
            "   - code_fix (str): EXACT replacement code\n"
            "3. code_fix format:\n"
            "   - NO markdown backticks\n"
            "   - Correct indentation to match original\n"
            "   - Include ALL lines that replace start_line to end_line\n"
            "4. If no violations: {{ \"violations\": [] }}\n"
            "5. NO extra text outside JSON\n\n"
            "CODE (with line numbers):\n{query_str}\n\n"
            "JSON Response:"
        )
        
        qa_prompt_tmpl = PromptTemplate(qa_prompt)
        
        query_engine = index.as_query_engine(
            llm=llm,
            text_qa_template=qa_prompt_tmpl,
            similarity_top_k=3,
            response_mode="compact"
        )
        
        numbered_code = "\n".join(
            f"{i+1} | {line}" for i, line in enumerate(request.code.splitlines())
        )
        
        logger.info("Querying LLM...")
        response = query_engine.query(numbered_code)
        response_text = str(response).strip()
        
        violations = []
        try:
            parsed = json.loads(response_text)
            violations = parsed.get("violations", [])
        except json.JSONDecodeError:
            start = response_text.find('{')
            end = response_text.rfind('}') + 1
            if start != -1 and end > start:
                try:
                    parsed = json.loads(response_text[start:end])
                    violations = parsed.get("violations", [])
                except json.JSONDecodeError:
                    logger.error(f"JSON parse error: {response_text[:500]}")
                    return []
            else:
                logger.error(f"No JSON found: {response_text[:500]}")
                return []
        
        normalized = []
        for v in violations:
            if not isinstance(v, dict):
                continue
            
            code_fix = v.get("code_fix", "").strip()
            if not code_fix:
                logger.warning(f"Missing code_fix for {v.get('rule_id', 'unknown')}")
                code_fix = f"# Manual fix required\n{v.get('code_snippet', '')}"
            
            normalized.append({
                "error_location": {
                    "start_line": v.get("start_line", 1),
                    "end_line": v.get("end_line", 1)
                },
                "code_snippet": v.get("code_snippet", ""),
                "diagnostics": {
                    "rule_id": v.get("rule_id", "UNKNOWN"),
                    "compliance_iso": v.get("iso_ref", ""),
                    "compliance_policy": v.get("policy_ref", "")
                },
                "suggested_fix": v.get("fix", "No description"),
                "code_fix": code_fix
            })
        
        logger.info(f"Found {len(normalized)} violation(s)")
        return normalized
            
    except Exception as e:
        logger.exception("Analysis error")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")