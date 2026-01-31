# Cell 1 - Setup imports, DB config, TTS and listen helpers
import os
import tempfile
import uuid
import time
import re
import json
from datetime import datetime
import psycopg2
import speech_recognition as sr
from gtts import gTTS
import playsound

# Note: Audio playback handled by playsound library

# ---------------- DB CONFIG - edit as needed ----------------
DB_CONFIG = {
    "dbname": os.getenv("DB_NAME", "RetailBilling"),
    "user": os.getenv("DB_USER", "postgres"),
    "password": os.getenv("DB_PASSWORD", "root"),
    "host": os.getenv("DB_HOST", "localhost"),
    "port": os.getenv("DB_PORT", "5432"),
}

# ---------------- TTS (gTTS + pygame) ----------------
def speak(text, lang_code='hi-IN'):
    """
    Speak text using gTTS. lang_code like 'hi-IN', 'mr-IN', 'en-IN' accepted.
    Uses first two letters for gTTS language code (hi, mr, en).
    """
    try:
        if not text:
            return
        
        # gTTS uses 'hi', 'mr', 'en' ... take prefix
        lang = lang_code[:2]
        tts = gTTS(text=str(text), lang=lang)
        tf = os.path.join(tempfile.gettempdir(), f"{uuid.uuid4()}.mp3")
        tts.save(tf)
        playsound.playsound(tf)
        try:
            os.remove(tf)
        except Exception:
            pass
    except Exception as e:
        # fallback: print and don't crash
        print("TTS Error:", e)
        print("Agent:", text)

# ---------------- Listen ----------------
recognizer = sr.Recognizer()

def listen(lang_code='hi-IN', prompt_text=None, timeout=6, phrase_time_limit=6):
    """
    Plays prompt_text (if provided) and listens via microphone.
    Returns recognized lowercase string or empty string on failure.
    """
    if prompt_text:
        speak(prompt_text, lang_code)
    
    try:
        with sr.Microphone() as source:
            print("🎤 Listening...")
            try:
                recognizer.adjust_for_ambient_noise(source, duration=0.6)
            except (AssertionError, AttributeError) as e:
                # Microphone stream may not be properly initialized
                print(f"⚠️ Warning: Could not adjust for ambient noise: {e}")
                # Continue anyway - some systems work without this step

            try:
                audio = recognizer.listen(source, timeout=timeout, phrase_time_limit=phrase_time_limit)
                text = recognizer.recognize_google(audio, language=lang_code)
                print("👤", text)
                return text.lower().strip()
            except sr.WaitTimeoutError:
                speak("I didn't hear anything.", lang_code)
            except sr.UnknownValueError:
                # speak a retry prompt in the requested language
                fallback = {
                    'hi-IN': "मैं समझ नहीं पाया, कृपया दोहराएँ।",
                    'mr-IN': "मला समजले नाही, कृपया पुन्हा बोला.",
                    'en-IN': "I did not understand, please repeat."
                }.get(lang_code, "I did not understand, please repeat.")
                speak(fallback, lang_code)
            except Exception as e:
                print("Listen error:", e)
                speak("There was an error with listening.", lang_code)
    except OSError as e:
        # Microphone not available or not accessible
        print(f"⚠️ Error: Microphone not available: {e}")
        print("⚠️ Speech recognition requires a microphone. Please check your audio settings.")
        return ""
    except Exception as e:
        print(f"⚠️ Error initializing microphone: {e}")
        return ""
    
    return ""


def get_db_connection():
    return psycopg2.connect(**DB_CONFIG)

# Cell 1.5 - Database Schema Setup (Using your SQL schema)
                    
def setup_complete_database_schema():
    """
    Create all required tables for the retail management system
    using the provided SQL schema
    """
    conn = get_db_connection()
    cur = conn.cursor()
    
    try:
        # Create USERS table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS users (
              id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
              username VARCHAR(255) NOT NULL UNIQUE,
              password VARCHAR(255) NOT NULL,
              email VARCHAR(255) NOT NULL UNIQUE,
              phone_number VARCHAR(15),
              role VARCHAR(20) NOT NULL,
              business_name VARCHAR(255),
              gstin VARCHAR(255),
              phone_number_2 VARCHAR(15),
              business_address VARCHAR(500),
              pincode VARCHAR(10),
              business_description VARCHAR(1000),
              state VARCHAR(100),
              business_type VARCHAR(100),
              business_category VARCHAR(100),
              signature_base64 TEXT,
              signature_url VARCHAR(500),
              created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        """)
        print("✅ Created/Verified users table")
        
        # Insert default admin user if not exists (align with backend schema requires is_verified)
        cur.execute("""
            INSERT INTO users (username, password, email, role, business_name, is_verified) 
            VALUES ('admin', 'admin123', 'admin@retail.com', 'ADMIN', 'Default Retail Store', TRUE)
            ON CONFLICT (username) DO NOTHING;
        """)
        
        # Create CUSTOMERS table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS customers (
              id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
              name VARCHAR(100) NOT NULL,
              email VARCHAR(255),
              phone VARCHAR(255) NOT NULL UNIQUE,
              address VARCHAR(255),
              gstin VARCHAR(15),
              balance DECIMAL(19,2) NOT NULL DEFAULT 0,
              user_id BIGINT NOT NULL,
              created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              CONSTRAINT fk_customer_user FOREIGN KEY (user_id) REFERENCES users(id)
            );
        """)
        print("✅ Created/Verified customers table")
        
        # Create ITEMS table (using your exact schema)
        cur.execute("""
            CREATE TABLE IF NOT EXISTS items (
              id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
              user_id BIGINT NOT NULL,
              name VARCHAR(100) NOT NULL,
              code VARCHAR(50) UNIQUE,
              category_id BIGINT,
              hsn_sac_code VARCHAR(10),
              expiry_date DATE,
              purchase_price DECIMAL(15,2) NOT NULL,
              maximumretailprice DECIMAL(15,2),
              sale_price DECIMAL(15,2),
              sale_price_mode VARCHAR(50),
              tax_rate DECIMAL(5,2),
              tax_type VARCHAR(50),
              discount_amount DECIMAL(15,2),
              discount_percentage DECIMAL(5,2),
              discount_type VARCHAR(50),
              primary_unit VARCHAR(255),
              secondary_unit VARCHAR(255),
              quantity INT NOT NULL DEFAULT 1,
              created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              final_price DECIMAL(15,2),
              CONSTRAINT fk_item_user FOREIGN KEY (user_id) REFERENCES users(id)
            );
        """)
        print("✅ Created/Verified items table")
        
        # Create INVENTORY table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS inventory (
              id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
              item_id BIGINT NOT NULL,
              opening_stock INT,
              current_stock INT,
              as_of_date DATE,
              min_stock_quantity INT,
              reorder_level INT,
              item_location VARCHAR(255),
              is_active BOOLEAN NOT NULL DEFAULT TRUE,
              user_id BIGINT NOT NULL,
              created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              last_updated TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              CONSTRAINT fk_inventory_item FOREIGN KEY (item_id) REFERENCES items(id),
              CONSTRAINT fk_inventory_user FOREIGN KEY (user_id) REFERENCES users(id)
            );
        """)
        print("✅ Created/Verified inventory table")
        
        # Create INVOICES table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS invoices (
              id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
              invoice_number VARCHAR(50) NOT NULL UNIQUE,
              customer_id BIGINT,
              date DATE DEFAULT CURRENT_DATE,
              total_amount DECIMAL(19,2) DEFAULT 0,
              tax_amount DECIMAL(19,2) DEFAULT 0,
              paid_amount DECIMAL(19,2) DEFAULT 0,
              remaining_amount DECIMAL(19,2) DEFAULT 0,
              status VARCHAR(255) DEFAULT 'PENDING',
              grand_total DECIMAL(19,2) NOT NULL DEFAULT 0,
              e_invoice_json TEXT,
              user_id BIGINT NOT NULL,
              created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              CONSTRAINT fk_invoice_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
              CONSTRAINT fk_invoice_user FOREIGN KEY (user_id) REFERENCES users(id)
            );
        """)
        print("✅ Created/Verified invoices table")
        
        # Create INVOICE_ITEMS table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS invoice_items (
              id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
              invoice_id BIGINT NOT NULL,
              item_id BIGINT NOT NULL,
              item_name VARCHAR(255) NOT NULL,
              quantity DECIMAL(19,2) DEFAULT 0,
              price DECIMAL(19,2) DEFAULT 0,
              tax DECIMAL(19,2) DEFAULT 0,
              amount DECIMAL(19,2) DEFAULT 0,
              CONSTRAINT fk_invoice_item_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id),
              CONSTRAINT fk_invoice_item_item FOREIGN KEY (item_id) REFERENCES items(id)
            );
        """)
        print("✅ Created/Verified invoice_items table")
        
        # Create BILLS table (for backward compatibility)
        cur.execute("""
            CREATE TABLE IF NOT EXISTS bills (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                invoice_no VARCHAR(100),
                bill_json JSONB,
                total_amount NUMERIC(19,2),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        print("✅ Created/Verified bills table (backward compatibility)")
        
        # Create helpful indexes
        cur.execute("CREATE INDEX IF NOT EXISTS idx_items_user ON items(user_id);")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_inventory_item ON inventory(item_id);")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_inventory_user ON inventory(user_id);")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_invoices_user ON invoices(user_id);")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_customers_user ON customers(user_id);")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_invoice_items_item ON invoice_items(item_id);")
        print("✅ Created/Verified all indexes")
        
        conn.commit()
        print("🎉 Database schema setup completed successfully!")
        
    except Exception as e:
        conn.rollback()
        print(f"❌ Error setting up database schema: {e}")
        raise
    finally:
        cur.close()
        conn.close()

def get_current_user_id():
    """
    Get the current user ID (default to admin user for now)
    In a real application, this would come from authentication
    """
    return 1  # Default admin user ID

# Run the schema setup when this cell is executed
setup_complete_database_schema()

# Cell 2.5 - Enhanced Number Validation Functions
def validate_and_extract_number(input_text, field_name, lang_code='hi-IN'):
    """
    Validate input and extract number with proper error messages
    """
    if not input_text:
        return None
    
    number_value = enhanced_extract_number_from_text(input_text)
    
    if number_value is None:
        error_msgs = {
            'hi-IN': f"कृपया {field_name} के लिए वैध संख्या बोलें।",
            'mr-IN': f"कृपया {field_name} साठी वैध संख्या बोला।",
            'en-IN': f"Please say a valid number for {field_name}."
        }
        speak(error_msgs[lang_code], lang_code)
        return None
    
    # Additional validation for specific fields
    if field_name in ['purchase price', 'unit price', 'sale price'] and number_value <= 0:
        error_msgs = {
            'hi-IN': f"{field_name} शून्य से अधिक होना चाहिए।",
            'mr-IN': f"{field_name} शून्यापेक्षा जास्त असावा।",
            'en-IN': f"{field_name} must be greater than zero."
        }
        speak(error_msgs[lang_code], lang_code)
        return None
    
    if field_name == 'stock' and number_value < 0:
        error_msgs = {
            'hi-IN': "स्टॉक ऋणात्मक नहीं हो सकता।",
            'mr-IN': "स्टॉक नकारात्मक असू शकत नाही।",
            'en-IN': "Stock cannot be negative."
        }
        speak(error_msgs[lang_code], lang_code)
        return None
    
    return number_value

def enhanced_extract_number_from_text(text):
    """
    Enhanced number extraction that understands complex number words like:
    - "one hundred" → 100
    - "fifty" → 50
    - "forty" → 40
    - "twelve" → 12
    - "nineteen" → 19
    - "two hundred fifty" → 250
    - "one thousand five hundred" → 1500
    """
    # Comprehensive number mappings
    number_map = {
        # Basic numbers
        'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
        'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
        
        # Teens
        'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
        'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19,
        
        # Tens
        'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50, 
        'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90,
        
        # Multipliers
        'hundred': 100, 'thousand': 1000,
        
        # Hindi numbers
        'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पाच': 5,
        'छह': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'नऊ': 9, 'दस': 10, 'दहा': 10,
        
        # Hindi teens
        'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15,
        'सोलह': 16, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19,
        
        # Hindi tens
        'बीस': 20, 'तीस': 30, 'चालीस': 40, 'पचास': 50,
        'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90,
        
        # Hindi multipliers
        'सौ': 100, 'हज़ार': 1000, 'हजार': 1000
    }
    
    # Try direct digit extraction first
    digit_match = re.search(r'(\d+(?:\.\d+)?)', text)
    if digit_match:
        return float(digit_match.group(1))
    
    # Convert number words to digits
    words = text.lower().split()
    total = 0
    current = 0
    last_multiplier = 1
    
    for word in words:
        if word in number_map:
            value = number_map[word]
            
            if value >= 100:
                # Handle multipliers (hundred, thousand)
                if current == 0:
                    current = 1
                current *= value
                
                # If we encounter a smaller multiplier after larger one, add current to total
                if value < last_multiplier:
                    total += current
                    current = 0
                
                last_multiplier = value
            else:
                current += value
        else:
            # Not a number word, stop parsing numbers
            break
    
    total += current
    
    # Return the parsed number if found, otherwise try simple word matching
    if total > 0:
        return float(total)
    
    # Fallback: try simple word-to-number conversion for common phrases
    simple_conversions = {
        'one hundred': 100, 'hundred': 100,
        'two hundred': 200, 'three hundred': 300,
        'four hundred': 400, 'five hundred': 500,
        'six hundred': 600, 'seven hundred': 700,
        'eight hundred': 800, 'nine hundred': 900,
        'fifty': 50, 'forty': 40, 'sixty': 60,
        'seventy': 70, 'eighty': 80, 'ninety': 90,
        'twelve': 12, 'thirteen': 13, 'fourteen': 14,
        'fifteen': 15, 'sixteen': 16, 'seventeen': 17,
        'eighteen': 18, 'nineteen': 19, 'thirty': 30
    }
    
    # Check for exact matches in simple conversions
    text_lower = text.lower().strip()
    for phrase, num in simple_conversions.items():
        if phrase in text_lower:
            return float(num)
    
    return None

# Cell 2 - Inventory functions (Limited fields as per existing function)
def enter_item_data_once(lang_code='hi-IN'):
    """
    Run one voice-driven cycle to add an item into items table.
    Limited fields: name, purchase price, sale price, quantity
    """
    conn = get_db_connection()
    cur = conn.cursor()
    
    user_id = get_current_user_id()

    msgs = {
        'ask_name': {
            'hi-IN': "कृपया आइटम का नाम बोलें।", 
            'mr-IN': "कृपया आयटमचे नाव बोला।", 
            'en-IN': "Please say the item name."
        },
        'ask_purchase': {
            'hi-IN': "कृपया खरीद मूल्य बोलें।", 
            'mr-IN': "कृपया खरेदी किंमत बोला।", 
            'en-IN': "Please say the purchase price."
        },
        'ask_sale': {
            'hi-IN': "कृपया बिक्री मूल्य बोलें।", 
            'mr-IN': "कृपया विक्री किंमत बोला।", 
            'en-IN': "Please say the sale price."
        },
        'ask_stock': {
            'hi-IN': "कृपया स्टॉक की मात्रा बोलें।", 
            'mr-IN': "कृपया स्टॉकची संख्या बोला।", 
            'en-IN': "Please say the stock quantity."
        },
        'success': {
            'hi-IN': "डेटा सफलतापूर्वक जोड़ा गया।", 
            'mr-IN': "डेटा यशस्वीरीत्या जोडला गेला।", 
            'en-IN': "Data inserted successfully."
        }
    }

    print(f"\n=== ADDING NEW ITEM ===")
    
    # Name
    while True:
        name = listen(lang_code, msgs['ask_name'][lang_code])
        if name:
            break

    # Purchase price
    while True:
        purchase_input = listen(lang_code, msgs['ask_purchase'][lang_code])
        if purchase_input:
            purchase = validate_and_extract_number(purchase_input, "purchase price", lang_code)
            if purchase is not None:
                break

    # Sale price
    while True:
        sale_price_input = listen(lang_code, msgs['ask_sale'][lang_code])
        if sale_price_input:
            sale_price = validate_and_extract_number(sale_price_input, "sale price", lang_code)
            if sale_price is not None:
                break

    # Stock quantity
    while True:
        stock_input = listen(lang_code, msgs['ask_stock'][lang_code])
        if stock_input:
            quantity = validate_and_extract_number(stock_input, "stock quantity", lang_code)
            if quantity is not None:
                quantity = int(quantity)
                break

    # Display final summary
    print(f"\n=== ITEM SUMMARY ===")
    print(f"Name: {name}")
    print(f"Purchase Price: {purchase}")
    print(f"Sale Price: {sale_price}")
    print(f"Stock Quantity: {quantity}")
    print("====================")
    
    try:
        # Insert into items table
        cur.execute("""
            INSERT INTO items (
                user_id, name, purchase_price, sale_price, quantity,
                created_date, last_updated, final_price
            ) VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, %s)
            RETURNING id
        """, (user_id, name, purchase, sale_price, quantity, sale_price))
        
        item_id = cur.fetchone()[0]
        
        # Also insert into inventory table
        cur.execute("""
            INSERT INTO inventory (
                item_id, current_stock, user_id, created_date, last_updated
            ) VALUES (%s, %s, %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        """, (item_id, quantity, user_id))
        
        conn.commit()
        speak(msgs['success'][lang_code], lang_code)
        print("✅ Item added successfully!")
        
    except Exception as e:
        conn.rollback()
        print("❌ Insert error:", e)
        error_msg = {
            'hi-IN': "डेटा डालने में त्रुटि हुई।",
            'mr-IN': "डेटा घालताना त्रुटी आली।",
            'en-IN': "Error inserting data."
        }
        speak(error_msg[lang_code], lang_code)
    finally:
        cur.close()
        conn.close()

def view_inventory():
    conn = get_db_connection()
    cur = conn.cursor()

    try:
        cur.execute("""
            SELECT id, name, purchase_price, sale_price, quantity
            FROM items
        """)
        records = cur.fetchall()

        if not records:
            print("⚠ Inventory is empty")
            speak("Inventory is empty.", "en-IN")
            return

        print("\n📦 INVENTORY LIST\n--------------------------")
        for item in records:
            print(item)

        # Check for low stock items (quantity < 5)
        low_stock_items = [record for record in records if record[4] < 5]
        if low_stock_items:
            print("\n⚠️ LOW STOCK ALERTS\n--------------------------")
            for item in low_stock_items:
                item_id, name, purchase_price, sale_price, quantity = item
                message = f"Low stock alert for {name}: {quantity} remaining"
                print(f"⚠️ {message}")
                speak(message, "en-IN")

        # Mark TODO as completed

    except Exception as e:
        print("❌ Error retrieving inventory:", e)
        speak("Error retrieving inventory.", "en-IN")

    finally:
        cur.close()
        conn.close()

def update_stock_voice(lang_code='hi-IN'):
    speak("Please say item ID.", lang_code)
    item_id = listen(lang_code)

    speak("Please say new stock quantity.", lang_code)
    qty = listen(lang_code)

    conn = get_db_connection()
    cur = conn.cursor()

    try:
        cur.execute("UPDATE items SET quantity=%s WHERE id=%s",
                    (int(qty), int(item_id)))

        conn.commit()
        speak("Stock updated successfully.", lang_code)
        print("✔ Stock updated for item:", item_id)

    except Exception as e:
        print("❌ Stock update error:", e)
        speak("Error updating stock.", lang_code)

    finally:
        cur.close()
        conn.close()

# ================= INVENTORY-ONLY MAIN MENU ================= #

def choose_language_voice():
    speak("Choose your language: Hindi, Marathi or English.", 'en-IN')
    while True:
        ans = listen('en-IN', "Please say your language.")
        if not ans:
            continue
        if "hindi" in ans or "हिंदी" in ans:
            return 'hi-IN'
        if "marathi" in ans or "मराठी" in ans:
            return 'mr-IN'
        if "english" in ans or "अंग्रेज़ी" in ans or "इंग्रजी" in ans:
            return 'en-IN'
        speak("Invalid choice. Please say Hindi, Marathi or English.", 'en-IN')


def inventory_menu(lang):
    menu_text = {
        "en-IN": "Say add item, view inventory, update stock or exit",
        "hi-IN": "आइटम जोड़ें, इन्वेंटरी देखें, स्टॉक अपडेट करें या बाहर निकलें",
        "mr-IN": "नवीन आयटम टाका, इन्व्हेंटरी दाखवा, स्टॉक अपडेट करा किंवा बाहेर पडा"
    }

    speak("Inventory menu started", lang)

    while True:
        speak(menu_text[lang], lang)
        ans = listen(lang)

        if not ans:
            continue

        # EXIT
        if any(w in ans for w in [
            "exit", "bye", "बंद", "खतम", "निघतो", "बाय", "अलविदा","बाहेर पडा",
        ]):
            speak("Exiting inventory", lang)
            break

        # ADD ITEM
        if any(w in ans for w in [
            "add", "add item", "नवीन", "आइटम"
        ]):
            speak("Adding item", lang)
            enter_item_data_once(lang)
            continue

        # VIEW INVENTORY ✅ FIXED (MARATHI INCLUDED)
        if any(w in ans for w in [
            "view", "inventory", "show",
            "इन्वेंटरी", "दाखवा", "इन्व्हेंटरी दाखवा",
            "किती माल", "माल दाखवा"
        ]):
            speak("Showing inventory", lang)
            view_inventory()
            continue

        # UPDATE STOCK
        if any(w in ans for w in [
            "update", "stock", "quantity",
            "स्टॉक", "माल अपडेट"
        ]):
            speak("Updating stock", lang)
            update_stock_voice(lang)
            continue

        speak("I did not understand, please repeat", lang)

# ================= RUN HERE ================= #
def main_menu_loop():
    lang = choose_language_voice()
    inventory_menu(lang)


# Start program only when run directly, not when imported
if __name__ == "__main__":
    main_menu_loop()
