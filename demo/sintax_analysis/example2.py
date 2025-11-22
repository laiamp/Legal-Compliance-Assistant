from backend.app.api.endpoints.iso_auditor import ISOCodeAnalyzer
import json

ecommerce_code = """
import sqlite3
import logging

def process_refund(transaction_id, customer_email):
    
    payment_gateway_config = {
        "gateway": "Stripe",
        "api_version": "v1",
        "secret_key": "sk_live_51Mc_DO_NOT_SHARE_THIS_SECRET",
        "timeout": 30
    }

    query = "SELECT * FROM orders "
    query += "WHERE transaction_id = '" 
    query += transaction_id 
    query += "'"
    
    logging.info(f"Refund processed for {customer_email} using key {payment_gateway_config['secret_key']}")

    return True
"""

def main():
    
    try:
        auditor = ISOCodeAnalyzer()
        
        json_result = auditor.analyze_code(ecommerce_code)
        
        print(json_result)
        
    except ValueError as e:
        print(e)
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    main()