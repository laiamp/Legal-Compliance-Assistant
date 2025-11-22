from ComplianceViolation import ComplianceViolation
import json
import requests
from typing import List, Dict
from dotenv import load_dotenv
import os

load_dotenv()

class ISOCodeAnalyzer:
    def __init__(self):
        self.api_key = os.getenv("TOGETHER_API_KEY")
        self.endpoint = "https://api.together.xyz/v1/chat/completions"
        # Using Llama-3-70b-Instruct for high reasoning capability
        self.model = "meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo"

    def analyze_code(self, code_string: str) -> List[Dict]:
        """
        Sends the code to Together AI and returns the list of JSON dicts 
        ready for your VS Code Extension API.
        """
        
        # The Prompt focused on ISO Standards
        system_prompt = (
            "You are an expert ISO/IEC 27001:2022 Compliance Auditor.\n"
            "Analyze the user's source code for security violations based strictly on these ISO controls:\n"
            "1. ISO A.5.17 (Authentication Info): Detect hardcoded secrets/keys.\n"
            "2. ISO A.8.28 (Secure Coding): Detect injection flaws (SQLi, XSS) and unsafe inputs.\n"
            "3. ISO A.8.24 (Cryptography): Detect weak crypto (MD5, SHA1).\n"
            "4. ISO A.8.12 (Data Leakage): Detect logging of PII/Secrets.\n\n"
            "Return a JSON object with key 'violations'. List every specific block of code that fails.\n"
            "Format: { 'violations': [ { 'start_line': int, 'end_line': int, 'code_snippet': str, 'rule_id': str, 'iso_ref': str, 'policy_ref': str, 'fix': str } ] }"
        )

        # Adding line numbers to help the AI identify location
        numbered_code = ""
        for idx, line in enumerate(code_string.split('\n')):
            numbered_code += f"{idx + 1} | {line}\n"

        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"ANALYZE THIS CODE:\n{numbered_code}"}
            ],
            "temperature": 0.0, # Deterministic for coding
            "response_format": { "type": "json_object" } # Enforce JSON
        }

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        try:
            response = requests.post(self.endpoint, json=payload, headers=headers)
            response.raise_for_status()
            
            # Parsing the response
            ai_content = response.json()['choices'][0]['message']['content']
            data = json.loads(ai_content)
            
            violations_list = []
            
            # Convert JSON Data to your Custom Class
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