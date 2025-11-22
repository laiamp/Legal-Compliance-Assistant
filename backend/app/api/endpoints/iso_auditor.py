# main.py
import os
import json
import requests
from typing import List, Dict, Optional
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, HTTPException
from pydantic import BaseModel
import logging

load_dotenv()

# Config
TOGETHER_API_KEY = ""  # set this in .env or environment
TOGETHER_ENDPOINT = "https://api.together.xyz/v1/chat/completions"
MODEL = "meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo"

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("analyzer")

# Pydantic request model
class CodeRequest(BaseModel):
    code: str

# Lightweight class to build final violation dicts
class ComplianceViolation:
    def __init__(
        self,
        start_line: Optional[int],
        end_line: Optional[int],
        code_snippet: str,
        rule_id: str,
        iso_ref: str,
        policy_ref: str,
        fix: str,
    ):
        self.start_line = int(start_line) if start_line is not None else None
        self.end_line = int(end_line) if end_line is not None else None
        self.code_snippet = code_snippet or ""
        self.rule_id = rule_id or "unknown"
        self.iso_ref = iso_ref or ""
        self.policy_ref = policy_ref or ""
        self.suggested_fix = fix or ""

    def to_dict(self) -> Dict:
        return {
            "error_location": {"start_line": self.start_line, "end_line": self.end_line},
            "code_snippet": self.code_snippet,
            "diagnostics": {
                "rule_id": self.rule_id,
                "compliance_iso": self.iso_ref,
                "compliance_policy": self.policy_ref,
            },
            "suggested_fix": self.suggested_fix,
        }

# Helper: extract balanced JSON substring
def _extract_balanced_json(text: str) -> Optional[str]:
    if not isinstance(text, str):
        return None
    start = None
    opening = None
    for i, ch in enumerate(text):
        if ch in "{[":
            start = i
            opening = ch
            break
    if start is None:
        return None
    closing = "}" if opening == "{" else "]"
    depth = 0
    in_str = False
    esc = False
    for i in range(start, len(text)):
        ch = text[i]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            continue
        else:
            if ch == '"':
                in_str = True
                continue
            if ch == opening:
                depth += 1
            elif ch == closing:
                depth -= 1
                if depth == 0:
                    return text[start : i + 1]
    return None

# Parsing function tailored to TogetherAI envelope you provided
def parse_together_response_to_violations(resp_json: dict) -> List[Dict]:
    try:
        ai_content = resp_json["choices"][0]["message"]["content"]
    except Exception as exc:
        logger.error("Could not read model envelope: %s", exc)
        raise HTTPException(status_code=502, detail="Cannot find model content in response envelope.")

    parsed = None
    if isinstance(ai_content, (dict, list)):
        parsed = ai_content
    elif isinstance(ai_content, str):
        s = ai_content.strip()
        # try direct parse
        try:
            parsed = json.loads(s)
        except json.JSONDecodeError:
            # try extract balanced JSON
            candidate = _extract_balanced_json(s)
            if candidate:
                try:
                    parsed = json.loads(candidate)
                except json.JSONDecodeError:
                    parsed = None
            else:
                parsed = None
    else:
        parsed = None

    if parsed is None:
        logger.debug("AI content (first 500 chars): %s", str(ai_content)[:500])
        raise HTTPException(status_code=502, detail="Unexpected LLM response shape; expected dict/list/JSON-string.")

    raw_issues = []

    # Case A: standard { "violations": [...] }
    if isinstance(parsed, dict) and isinstance(parsed.get("violations"), list):
        raw_issues = parsed["violations"]

    # Case B: shape like your sample: { "analysis": { "code": "...", "issues": [...] }, ... }
    elif isinstance(parsed, dict) and "analysis" in parsed and isinstance(parsed["analysis"], dict):
        analysis = parsed["analysis"]
        code_snippet = analysis.get("code", "")
        issues = analysis.get("issues", [])
        if isinstance(issues, list):
            for item in issues:
                if not isinstance(item, dict):
                    continue
                raw_issues.append(
                    {
                        "start_line": item.get("start_line"),
                        "end_line": item.get("end_line"),
                        "code_snippet": code_snippet,
                        "rule_id": item.get("type") or item.get("rule_id") or "unknown",
                        "iso_ref": item.get("iso_ref", ""),
                        "policy_ref": item.get("policy_ref", ""),
                        "fix": item.get("recommendation") or item.get("example") or item.get("description", ""),
                    }
                )

    # Case C: provider returned list of issues directly
    elif isinstance(parsed, list):
        raw_issues = parsed

    # Case D: parsed looks like a single violation dict
    elif isinstance(parsed, dict) and any(k in parsed for k in ("start_line", "end_line", "code_snippet", "rule_id", "type")):
        raw_issues = [parsed]

    # fallback: try other common keys
    if not raw_issues and isinstance(parsed, dict):
        for key in ("data", "result", "items", "issues"):
            if isinstance(parsed.get(key), list) and parsed.get(key):
                raw_issues = parsed.get(key)
                break

    if not isinstance(raw_issues, list):
        raise HTTPException(status_code=502, detail="Could not normalize response to a list of issues.")

    # Map raw_issues -> normalized violation dicts
    violations_list: List[Dict] = []
    for v in raw_issues:
        if not isinstance(v, dict):
            continue
        violation = ComplianceViolation(
            start_line=v.get("start_line"),
            end_line=v.get("end_line"),
            code_snippet=v.get("code_snippet") or v.get("code") or "",
            rule_id=v.get("rule_id") or v.get("type") or "unknown",
            iso_ref=v.get("iso_ref", ""),
            policy_ref=v.get("policy_ref", ""),
            fix=v.get("fix") or v.get("recommendation") or v.get("example") or v.get("description", ""),
        )
        violations_list.append(violation.to_dict())

    return violations_list

# Router + FastAPI app
router = APIRouter()
app = FastAPI(title="Legal Compliance Assistant")

@router.post("/", response_model=List[Dict])
def analyze_code(request: CodeRequest) -> List[Dict]:
    # ensure API key present
    if not TOGETHER_API_KEY:
        logger.error("TOGETHER_API_KEY not set in environment")
        raise HTTPException(status_code=500, detail="Server misconfiguration: TOGETHER_API_KEY is missing.")

    # Build numbered code for context
    numbered_code = "\n".join(f"{i+1} | {line}" for i, line in enumerate(request.code.splitlines()))
    system_prompt = (
        "You are a compliance and security analyst for code. Reply with JSON only. "
        "Return either an object with a top-level 'violations' array or a JSON object that contains "
        "'analysis': { 'issues': [...] } where each issue includes 'type' or 'rule_id', 'description', and 'recommendation'. "
        "Do not include any additional text."
    )

    payload = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"ANALYZE THIS CODE:\n{numbered_code}"},
        ],
        "temperature": 0.0,
        "response_format": {"type": "json_object"},
    }

    headers = {"Authorization": f"Bearer {TOGETHER_API_KEY}", "Content-Type": "application/json"}

    try:
        resp = requests.post(TOGETHER_ENDPOINT, json=payload, headers=headers, timeout=30)
        resp.raise_for_status()
    except requests.RequestException as exc:
        logger.exception("Request to Together failed")
        raise HTTPException(status_code=502, detail=f"Failed to call LLM provider: {exc}")

    # parse provider envelope and normalize to list of violation dicts
    try:
        resp_json = resp.json()
    except Exception as exc:
        logger.exception("Failed to parse provider JSON")
        raise HTTPException(status_code=502, detail=f"Invalid JSON from provider: {exc}")

    violations_list = parse_together_response_to_violations(resp_json)

    # Always return a Python list (not string)
    return violations_list

# include router and run
app.include_router(router)