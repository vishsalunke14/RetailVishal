"""
Bills API endpoints for serving voice-generated bills
"""
from fastapi import HTTPException
from fastapi.responses import JSONResponse
from pathlib import Path
from datetime import datetime
import json


BILLS_DIR = Path(__file__).parent / "bills"


def transform_bill_to_sale_data(bill_data: dict, user_id: int = None) -> dict:
    """
    Transform bill JSON to SaleData format for frontend compatibility.
    
    Bill format:
    {
        "invoice_no": "INV...",
        "items": [{"item_id": 1, "name": "...", "qty": 2.0, "unit_price": 30.0, "amount": 60.0}],
        "total_amount": 100.0,
        "grand_total": 100.0,
        "tax_amount": 0.0,
        "created_at": "2026-01-01T..."
    }
    
    SaleData format:
    {
        "id": "...",
        "invoiceNumber": "...",
        "customerName": "Cash Sale",
        "paymentMode": "Cash",
        "totalAmount": "100.0",
        "date": "2026-01-01",
        "items": [{"itemName": "...", "quantity": "2.0", "unit": "pcs", "rate": "30.0", "tax": "0.0"}],
        "userId": "..."
    }
    """
    try:
        invoice_no = bill_data.get("invoice_no", "")
        total_amount = bill_data.get("total_amount") or bill_data.get("grand_total", 0.0)
        created_at = bill_data.get("created_at", "")
        
        # Parse date
        try:
            if isinstance(created_at, str):
                # Parse ISO format: "2026-01-01T17:40:55.818220"
                if 'T' in created_at:
                    dt = datetime.fromisoformat(created_at.replace('Z', '+00:00').split('.')[0])
                else:
                    dt = datetime.strptime(created_at, "%Y-%m-%d")
                date_str = dt.strftime("%Y-%m-%d")
            else:
                date_str = datetime.now().strftime("%Y-%m-%d")
        except:
            date_str = datetime.now().strftime("%Y-%m-%d")
        
        # Transform items
        items = []
        for item in bill_data.get("items", []):
            items.append({
                "itemName": item.get("name", "Unknown Item"),
                "quantity": str(item.get("qty", 0)),
                "unit": "pcs",  # Default unit
                "rate": str(item.get("unit_price", 0)),
                "tax": "0.0"  # Default tax
            })
        
        # Ensure total_amount is a valid number
        try:
            total_amount_value = float(total_amount) if total_amount else 0.0
        except (ValueError, TypeError):
            total_amount_value = 0.0
        
        sale_data = {
            "id": invoice_no or f"bill_{datetime.now().timestamp()}",  # Use invoice number as ID
            "invoiceNumber": invoice_no or "",
            "customerName": "Cash Sale",  # Voice bills are typically cash sales
            "paymentMode": "Cash",
            "totalAmount": str(total_amount_value),  # Ensure it's a string representation
            "date": date_str,
            "items": items,
            "userId": str(user_id) if user_id else "1"  # Default to user 1 if not provided
        }
        
        # Debug: Print the transformed data
        print(f"✅ Transformed bill {invoice_no}: customerName='{sale_data['customerName']}', totalAmount='{sale_data['totalAmount']}'")
        
        return sale_data
    except Exception as e:
        print(f"❌ Error transforming bill data: {e}")
        import traceback
        traceback.print_exc()
        return None


def get_all_bills(user_id: int = None):
    """
    Get all bills from the bills directory.
    Returns bills in SaleData format.
    """
    try:
        if not BILLS_DIR.exists():
            return []
        
        bills = []
        for bill_file in sorted(BILLS_DIR.glob("*.json"), key=lambda x: x.stat().st_mtime, reverse=True):
            try:
                with open(bill_file, 'r', encoding='utf-8') as f:
                    bill_data = json.load(f)
                
                # Transform bill JSON to SaleData format
                sale_data = transform_bill_to_sale_data(bill_data, user_id)
                if sale_data:
                    bills.append(sale_data)
            except Exception as e:
                print(f"⚠️ Error reading bill {bill_file.name}: {e}")
                continue
        
        return bills
    except Exception as e:
        print(f"❌ Error listing bills: {e}")
        import traceback
        traceback.print_exc()
        return []


def get_bill_by_invoice(invoice_number: str, user_id: int = None):
    """
    Get a specific bill by invoice number.
    Returns bill in SaleData format.
    """
    try:
        bill_file = BILLS_DIR / f"{invoice_number}.json"
        
        if not bill_file.exists():
            return None
        
        with open(bill_file, 'r', encoding='utf-8') as f:
            bill_data = json.load(f)
        
        sale_data = transform_bill_to_sale_data(bill_data, user_id)
        return sale_data
    except Exception as e:
        print(f"❌ Error getting bill {invoice_number}: {e}")
        import traceback
        traceback.print_exc()
        return None

