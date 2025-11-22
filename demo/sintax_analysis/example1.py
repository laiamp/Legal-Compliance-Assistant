from backend.app.api.endpoints.iso_auditor import ISOCodeAnalyzer
import json

# Código de prueba "hardcodeado" para testear rápido (con violaciones ISO)
bad_code_example = """
import hashlib
import logging

def login(username, password):
    secret_api_key = "12345-ABCDE-SECRET"
    
    hash_pass = hashlib.md5(password.encode()).hexdigest()
    
    print(f"User {username} logged in with pass: {password}")
    
    return True
"""

def main():
    
    try:
        auditor = ISOCodeAnalyzer()
        
        json_result = auditor.analyze_code(bad_code_example)
        
        print(json_result)
        
    except ValueError as e:
        print(e)
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    main()