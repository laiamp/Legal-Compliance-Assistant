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
    filename: str = "unknown"

# Router
router = APIRouter()

@router.post("/", response_model=str)
def create_report(request: CodeRequest) -> str:
    # Ensure API key present
    if not TOGETHER_API_KEY:
        logger.error("TOGETHER_API_KEY not set in environment")
        raise HTTPException(status_code=500, detail="Server misconfiguration: TOGETHER_API_KEY is missing.")

    try:
        # If no vector index exists, inform and continue (caller should ideally build the index)
        if not (STORAGE_DIR / "docstore.json").exists():
            logger.warning("No vector index found - returning informational message")
            return "No vector index found. Please run the ingest process to build the policy/legal document index before requesting enriched reports."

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
            "You are a compliance and security analyst for code. Analyze ONLY the code provided below.\n"
            "Do NOT reference any API endpoints, server internals, or the analyze_code endpoint. Focus exclusively on the file content and produce a clear, Markdown-formatted report.\n\n"
            "INSTRUCTIONS:\n"
            "- Start the report with a single global risk score from 1 to 5 (5 = highest risk).\n"
            "- Provide a concise overview, list compliance issues and security vulnerabilities, a risk summary, and concrete remediation steps.\n"
            "- Keep the report focused on the provided file and its contents.\n\n"
            "File name: {file_name}\n"
            "CODE TO ANALYZE (numbered):\n{query_str}\n\n"
            "Produce the report in Markdown format:"
        )

        qa_prompt_tmpl = PromptTemplate(qa_prompt_str)

        # Create query engine with custom LLM and prompt
        query_engine = index.as_query_engine(
            llm=llm,
            text_qa_template=qa_prompt_tmpl,
            similarity_top_k=3,
            response_mode="compact"
        )

        # Number the code lines and include filename
        numbered_code = "\n".join(f"{i+1} | {line}" for i, line in enumerate(request.code.splitlines()))
        query_str = numbered_code

        # Query the engine
        logger.info("Querying vector-informed LLM...")
        response = query_engine.query(query_str, text_qa_template_kwargs={"file_name": request.filename})

        response_text = str(response).strip()

        return response_text

    except Exception as e:
        logger.exception("Error analyzing code")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")