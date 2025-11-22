import json

class ComplianceViolation:
    """
    Custom Data Structure to represent a compliance violation.
    """
    def __init__(self, line_number: int, code_snippet: str, rule_id: str, iso_ref: str, policy_ref: str, fix: str):
        self.line_number = line_number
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
            "line_number": self.line_number,
            "code_snippet": self.code_snippet,
            "diagnostics": {
                "rule_id": self.rule_id,
                "compliance_iso": self.iso_ref,
                "compliance_policy": self.policy_ref
            },
            "suggested_fix": self.suggested_fix
        }

    def __repr__(self):
        return f"<Violation {self.rule_id} at Line {self.line_number}>"