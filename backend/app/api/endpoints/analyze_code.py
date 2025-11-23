# main.py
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

# Config
TOGETHER_API_KEY = "tgp_v1_AlvMaIy2MTblgj22NvyE4h8ywo5iF70w1S7w3nt-VuA"
STORAGE_DIR = Path("../storage")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("analyzer")

# Pydantic request model
class CodeRequest(BaseModel):
    code: str

# Router
router = APIRouter()

@router.post("/", response_model=List[Dict])
def analyze_code(request: CodeRequest) -> List[Dict]:
    # Ensure API key present
    if not TOGETHER_API_KEY:
        logger.error("TOGETHER_API_KEY not set in environment")
        raise HTTPException(status_code=500, detail="Server misconfiguration: TOGETHER_API_KEY is missing.")

    try:
        # Load vector index with legal/policy documents
        if not (STORAGE_DIR / "docstore.json").exists():
            logger.warning("No vector index found - returning empty violations")
            return []
        
        logger.info("Loading vector index...")
        embed_model = HuggingFaceEmbedding(model_name="sentence-transformers/all-MiniLM-L6-v2")
        storage_context = StorageContext.from_defaults(persist_dir=str(STORAGE_DIR))
        index = load_index_from_storage(storage_context, embed_model=embed_model)
        
        # Initialize TogetherAI LLM
        llm = TogetherLLM(
            model="meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo",
            api_key=TOGETHER_API_KEY,
            temperature=0.0
        )
        
        # Create custom prompt template
        qa_prompt_str = (
            "Context information from legal/policy documents is below.\n"
            "---------------------\n"
            "{context_str}\n"
            "---------------------\n"
            "You are a compliance and security analyst for code. Analyze the following code against the legal and policy context provided as well as general security breaches and vulnerabilities. \n\n"
            "INSTRUCTIONS:\n"
            "- Return ONLY a valid JSON object with key 'violations'.\n"
            "- Format: {{ \"violations\": [ {{ \"start_line\": int, \"end_line\": int, \"code_snippet\": str, \"rule_id\": str, \"iso_ref\": str, \"policy_ref\": str, \"fix\": str }} ] }}\n"
            "- Each violation must include all fields.\n"
            "- If no violations found, return {{ \"violations\": [] }}\n"
            "- Do not include any additional text outside the JSON object.\n\n"
            "- INSTRUCTION FOR 'code_fix': Provide the EXACT code replacement for the identified violation. Do NOT use markdown backticks (```). Maintain the correct indentation to fit into the original file.\n\n"
            "CODE TO ANALYZE:\n{query_str}\n\n"
            "Response (JSON only):"
        )
        
        qa_prompt_tmpl = PromptTemplate(qa_prompt_str)
        
        # Create query engine with custom LLM and prompt
        query_engine = index.as_query_engine(
            llm=llm,
            text_qa_template=qa_prompt_tmpl,
            similarity_top_k=3,
            response_mode="compact"
        )
        
        # Number the code lines
        numbered_code = "\n".join(f"{i+1} | {line}" for i, line in enumerate(request.code.splitlines()))
        
        # Query the engine
        logger.info("Querying vector-informed LLM...")
        response = query_engine.query(numbered_code)
        
        # Parse JSON response
        response_text = str(response).strip()
        
        # Try to parse as JSON
        try:
            parsed = json.loads(response_text)
            violations = parsed.get("violations", [])
            
            # Validate and normalize violation structure to match frontend expectations
            normalized_violations = []
            for v in violations:
                if isinstance(v, dict):
                    normalized_violations.append({
                        "error_location": {
                            "start_line": v.get("start_line", 1),
                            "end_line": v.get("end_line", 1)
                        },
                        "code_snippet": v.get("code_snippet", ""),
                        "diagnostics": {
                            "rule_id": v.get("rule_id", "unknown"),
                            "compliance_iso": v.get("iso_ref", ""),
                            "compliance_policy": v.get("policy_ref", "")
                        },
                        "suggested_fix": v.get("fix", ""),
                        "code_fix": v.get("code_fix", "")
                    })
            
            logger.info(f"Found {len(normalized_violations)} violation(s)")
            return normalized_violations
        except json.JSONDecodeError:
            # Try to extract JSON from response
            start = response_text.find('{')
            end = response_text.rfind('}') + 1
            if start != -1 and end > start:
                try:
                    parsed = json.loads(response_text[start:end])
                    violations = parsed.get("violations", [])
                    
                    # Validate and normalize violation structure to match frontend expectations
                    normalized_violations = []
                    for v in violations:
                        if isinstance(v, dict):
                            normalized_violations.append({
                                "error_location": {
                                    "start_line": v.get("start_line", 1),
                                    "end_line": v.get("end_line", 1)
                                },
                                "code_snippet": v.get("code_snippet", ""),
                                "diagnostics": {
                                    "rule_id": v.get("rule_id", "unknown"),
                                    "compliance_iso": v.get("iso_ref", ""),
                                    "compliance_policy": v.get("policy_ref", "")
                                },
                                "suggested_fix": v.get("fix", ""),
                                "code_fix": v.get("code_fix", "")

                            })
                    
                    logger.info(f"Found {len(normalized_violations)} violation(s)")
                    return normalized_violations
                except json.JSONDecodeError:
                    pass
            
            logger.error(f"Could not parse LLM response as JSON: {response_text[:500]}")
            return []
            
    except Exception as e:
        logger.exception("Error analyzing code")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")