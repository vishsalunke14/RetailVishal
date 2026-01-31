#!/usr/bin/env python3
"""
Test script to verify the invoice saving fix
"""
import sys
import os
sys.path.append('ai')

from Retail_bill import save_invoice_to_db, get_db_connection

def test_invoice_save():
    """Test saving an invoice with sample data"""
    print("Testing invoice saving functionality...")

    # Sample cart data
    cart = [
        {
            "item_id": 1,  # Assuming item with ID 1 exists
            "name": "Test Item",
            "qty": 2,
            "unit_price": 10.0,
            "amount": 20.0
        }
    ]

    total_amount = 20.0

    # Test the save function
    try:
        invoice_no = save_invoice_to_db(cart, total_amount, 'en-IN')
        if invoice_no:
            print(f"✅ Invoice saved successfully! Invoice number: {invoice_no}")
            return True
        else:
            print("❌ Failed to save invoice")
            return False
    except Exception as e:
        print(f"❌ Error during invoice save: {e}")
        return False

def check_database_state():
    """Check the database state before and after the test"""
    print("\nChecking database state...")

    conn = get_db_connection()
    cur = conn.cursor()

    try:
        # Check items table
        cur.execute("SELECT id, name, quantity FROM items LIMIT 5")
        items = cur.fetchall()
        print("Items table (first 5 rows):")
        for item in items:
            print(f"  ID: {item[0]}, Name: {item[1]}, Quantity: {item[2]}")

        # Check inventory table
        cur.execute("SELECT item_id, current_stock FROM inventory LIMIT 5")
        inventory = cur.fetchall()
        print("\nInventory table (first 5 rows):")
        for inv in inventory:
            print(f"  Item ID: {inv[0]}, Current Stock: {inv[1]}")

        # Check recent invoices
        cur.execute("SELECT invoice_number, total_amount FROM invoices ORDER BY created_at DESC LIMIT 3")
        invoices = cur.fetchall()
        print("\nRecent invoices (last 3):")
        for inv in invoices:
            print(f"  Invoice: {inv[0]}, Total: {inv[1]}")

    except Exception as e:
        print(f"Error checking database: {e}")
    finally:
        cur.close()
        conn.close()

if __name__ == "__main__":
    print("=== Invoice Saving Fix Test ===")

    # Check initial database state
    print("Initial database state:")
    check_database_state()

    # Run the test
    print("\n" + "="*50)
    success = test_invoice_save()

    # Check final database state
    print("\nFinal database state:")
    check_database_state()

    print("\n" + "="*50)
    if success:
        print("✅ Test PASSED: Invoice saving works correctly!")
    else:
        print("❌ Test FAILED: Invoice saving still has issues.")
