import json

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
            return f"<Violation {self.rule_id} between Lines {self.start_line} and {self.end_line}>"
