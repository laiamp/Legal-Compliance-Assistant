# backend/app/models/code_analysis.py
import re
import ast
from typing import List, Dict
import requests

class CodeAnalysisExpert:
    def __init__(self, gdpr_knowledge: dict, company_policy: dict):
        self.gdpr_rules = self._compile_gdpr_rules(gdpr_knowledge)
        self.company_rules = self._compile_company_rules(company_policy)
    
    def analyze_code(self, code: str, language: str) -> List[Dict]:
        issues = []
        
        # Análisis de patrones básicos
        issues.extend(self._detect_hardcoded_secrets(code))
        issues.extend(self._detect_unencrypted_data(code))
        issues.extend(self._detect_consent_issues(code))
        
        # Análisis específico por lenguaje
        if language == "python":
            issues.extend(self._analyze_python_specific(code))
        elif language == "javascript":
            issues.extend(self._analyze_javascript_specific(code))
        
        return self._prioritize_issues(issues)
    
    def _detect_hardcoded_secrets(self, code: str):
        patterns = [
            r'(api[_-]?key|password|secret)\s*=\s*["\'][^"\']+["\']',
            r'(?:AWS|aws)_(?:SECRET|secret)[^=]*=[^"\']*[^\s]',
            r'password\s*:\s*["\'][^"\']+["\']'
        ]
        
        issues = []
        for pattern in patterns:
            for match in re.finditer(pattern, code, re.IGNORECASE):
                issues.append({
                    "type": "HARDCODED_SECRET",
                    "message": "Credenciales hardcodeadas detectadas",
                    "severity": "HIGH",
                    "line": self._get_line_number(code, match.start()),
                    "suggestion": "Usa variables de entorno o un gestor de secretos"
                })
        return issues