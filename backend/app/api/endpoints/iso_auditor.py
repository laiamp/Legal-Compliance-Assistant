import json
import requests
from typing import List, Dict
from dotenv import load_dotenv
from fastapi import APIRouter
from pydantic import BaseModel
import uvicorn
import os
load_dotenv()

api_key = os.getenv("TOGETHER_API_KEY")
endpoint = "https://api.together.xyz/v1/chat/completions"
# our model used is meta-llama from togetherai
model = "meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo"

import json

class CodeRequest(BaseModel):
    code: str

class ComplianceViolation:
    """
    Custom Data Structure to represent a compliance violation.
    """
    def __init__(self, start_line: int, end_line: int,  code_snippet: str, rule_id: str, iso_ref: str, policy_ref: str, fix: str):
        self.start_line = start_line,
        self.end_line = end_line,
        self.code_snippet = code_snippet.strip()
        self.rule_id = rule_id
        self.iso_ref = iso_ref
        self.policy_ref = policy_ref
        self.suggested_fix = fix

    def to_dict(self):
        """
        Converts the class instance into a structured dictionary
        ready to be serialized into JSON for the API.
        """
        return {
            "error_location":{
                "start_line": self.start_line,
                "end_line": self.end_line, 
            }, 
            "code_snippet": self.code_snippet,
            "diagnostics": {
                "rule_id": self.rule_id,
                "compliance_iso": self.iso_ref,
                "compliance_policy": self.policy_ref
            },
            "suggested_fix": self.suggested_fix
        }

    def __repr__(self):
        if self.start == self.end:
            return f"<Violation {self.rule_id} at Line {self.start_line}>"
        else:
            return f"<Violation {self.rule_id} between Lines{self.start_line} and {self.end_line}>"


router = APIRouter()

@router.post("")
def analyze_code(request: CodeRequest) -> List[Dict]:
    """
    Sends the code to Together AI and returns the list of JSON dicts 
    ready for your VS Code Extension API.
    """

    # Dummy return - single violation from line 1-5
    dummy_violation = ComplianceViolation(
        start_line=1,
        end_line=5,
        code_snippet="import json\nimport requests\nfrom typing import List, Dict\nfrom dotenv import load_dotenv\nfrom fastapi import APIRouter",
        rule_id="ISO-27001-A.9.4.1",
        iso_ref="ISO 27001:2022 - A.9.4.1 Information access restriction",
        policy_ref="Company Policy Section 3.2 - Secure Configuration",
        fix="Remove hardcoded credentials and use environment variables or secret management"
    )
    return [dummy_violation.to_dict()] 
    
    # we have a dictionary with differents prompts 
    system_prompt = "" # TODO 

    numbered_code = ""
    for idx, line in enumerate(request.code.split('\n')):
        numbered_code += f"{idx + 1} | {line}\n"

    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"ANALYZE THIS CODE:\n{numbered_code}"}
        ],
        "temperature": 0.0, # Deterministic for coding
        "response_format": { "type": "json_object" } # Enforce JSON
    }

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }

    try:
        response = requests.post(endpoint, json=payload, headers=headers)
        response.raise_for_status()
        
        # parsing
        ai_content = response.json()['choices'][0]['message']['content']
        data = json.loads(ai_content)
        
        violations_list = []
        
        # we convert JSON Data to your Custom Class
        for v in data.get("violations", []):
            violation_obj = ComplianceViolation(
                start_line=v.get("start_line"),
                end_line=v.get("end_line"),
                code_snippet=v.get("code_snippet"),
                rule_id=v.get("rule_id"),
                iso_ref=v.get("iso_ref"),
                policy_ref=v.get("policy_ref"),
                fix=v.get("fix")
            )
            violations_list.append(violation_obj.to_dict())
            
        return json.dumps(violations_list, indent=4)

    except Exception as e:
        return json.dumps({"error": f"Analysis failed: {str(e)}"})