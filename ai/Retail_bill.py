# Cell 1 - Setup imports, Backend API config, TTS and listen helpers
import os
import tempfile
import uuid
import time
import re
import json
import sys
from datetime import datetime
import requests
import speech_recognition as sr
from gtts import gTTS
import playsound
import psycopg2

# Add src to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

# Import backend API clients
from src.api.client import BackendClient
from src.api.auth import AuthManager
from src.api.inventory_api import InventoryAPI
from src.api.item_api import ItemAPI
from src.api.invoice_api import InvoiceAPI
from src.utils.config import Config

# Global API clients and config
config = None
client = None
auth = None
inventory_api = None
item_api = None
invoice_api = None

def initialize_backend_api():
    """
    Initialize backend API clients and authenticate
    """
    global config, client, auth, inventory_api, item_api, invoice_api

    try:
        # Load configuration
        config = Config()

        # Initialize API client
        client = BackendClient(
            config.backend_url,
            timeout=config.request_timeout
        )

        # Initialize authentication
        auth = AuthManager(client)

        # Authenticate
        success = auth.login(
            config.ai_service_username,
            config.ai_service_password
        )

        if not success:
            print("❌ Backend authentication failed")
            return False

        print("✅ Backend authentication successful")

        # Initialize API services
        inventory_api = InventoryAPI(client)
        item_api = ItemAPI(client)
        invoice_api = InvoiceAPI(client)

        return True

    except Exception as e:
        print(f"❌ Failed to initialize backend API: {e}")
        return False

# Note: Audio playback handled by playsound library

# ---------------- DB CONFIG - edit as needed ----------------
DB_CONFIG = {
    "dbname": os.getenv("DB_NAME", "RetailBilling"),
    "user": os.getenv("DB_USER", "postgres"),
    "password": os.getenv("DB_PASSWORD", "root"),
    "host": os.getenv("DB_HOST", "localhost"),
    "port": os.getenv("DB_PORT", "5432"),
}

# ---------------- TTS (gTTS + playsound) ----------------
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
    with sr.Microphone() as source:
        print("🎤 Listening...")
        recognizer.adjust_for_ambient_noise(source, duration=0.6)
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
              stock_quantity INT NOT NULL DEFAULT 1,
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
    Get the current authenticated user's ID from backend.
    Returns the logged-in user's ID from AuthManager.
    
    Returns:
        User ID from authenticated session, or raises exception if not authenticated
    """
    global auth
    
    # Try to get from authenticated session
    if auth:
        user_id = auth.get_current_user_id()
        if user_id:
            return user_id
    
    # Fallback: if auth failed or not initialized, we can't determine user
    # This should not happen in normal flow, but provide a clear error
    raise Exception(
        "❌ User not authenticated. Cannot determine user_id. "
        "Please ensure backend API authentication is successful or pass user_id explicitly."
    )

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

# Cell 3 - Enhanced Billing functions (Updates invoices, invoice_items, and inventory)
def load_inventory_to_dict(user_id=None):
    """Load items with their current stock from backend API with database fallback"""
    try:
        # Try backend API first
        if not inventory_api:
            if not initialize_backend_api():
                print("⚠️ Backend API authentication failed, using database fallback")
                return load_inventory_from_db(user_id)

        # Get inventory from API
        try:
            response = inventory_api.get_inventory()
            if not response or 'data' not in response:
                print("⚠️ Failed to fetch inventory from API, using database fallback")
                return load_inventory_from_db(user_id)

            inv = {}
            for item in response['data']:
                name = item.get('name', '').lower()
                if name:
                    inv[name] = {
                        "id": item.get('id'),
                        "name": item.get('name'),
                        "sale_price": float(item.get('sale_price', 0)),
                        "current_stock": int(item.get('current_stock', 0))
                    }
            print(f"✅ Loaded {len(inv)} items from backend API")
            return inv
        except Exception as api_error:
            print(f"⚠️ API error: {api_error}, using database fallback")
            return load_inventory_from_db(user_id)

    except Exception as e:
        print(f"⚠️ Error loading inventory from API: {e}, using database fallback")
        return load_inventory_from_db(user_id)

def load_inventory_from_db(user_id=None):
    """
    Load items with their current stock directly from database.
    Uses the Item and Inventory models as per backend Java models:
    - Item model: items table with user_id, name, sale_price
    - Inventory model: inventory table with item_id, user_id, current_stock, is_active
    
    The relationship is: Item (One) -> Inventory (Many)
    We filter for active inventory records belonging to the user.
    """
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        
        # Use provided user_id or fallback to get_current_user_id()
        if user_id is None:
            user_id = get_current_user_id()
        
        print(f"🔍 Loading inventory for user_id: {user_id}")
        
        # Debug: Check if items exist
        cur.execute("SELECT COUNT(*) FROM items WHERE user_id = %s", (user_id,))
        item_count = cur.fetchone()[0]
        print(f"  📊 Total items in database for user_id {user_id}: {item_count}")
        
        # Debug: Check if inventory records exist
        cur.execute("""
            SELECT COUNT(*) 
            FROM inventory 
            WHERE user_id = %s AND is_active = TRUE
        """, (user_id,))
        inv_count = cur.fetchone()[0]
        print(f"  📊 Active inventory records for user_id {user_id}: {inv_count}")
        
        # Query matching Java models:
        # - Item model: @Table(name = "items") with user_id, name, sale_price, quantity
        #   Field: private Integer quantity = 1; (maps to 'quantity' column in database)
        # - Inventory model: @Table(name = "inventory") with item_id, user_id, current_stock, is_active
        #   Field: private Integer currentStock; (maps to 'current_stock' column in database)
        # Relationship: Item (One) -> Inventory (Many) - one item can have multiple inventory records
        # Strategy: Use LEFT JOIN to include all items, then:
        #   1. If inventory records exist: use SUM(inv.current_stock) from inventory table
        #   2. If no inventory records: fallback to Item.quantity (default stock from Item model)
        # Filter by:
        #   1. items.user_id = user_id (Item belongs to user)
        #   2. inventory.user_id = user_id (Inventory belongs to user, if exists)
        #   3. inventory.is_active = TRUE (Only active inventory records)
        # If multiple inventory records exist for an item, we SUM the stock (e.g., different locations)
        cur.execute("""
            SELECT 
                i.id,
                i.name,
                i.sale_price,
                COALESCE(SUM(inv.current_stock), i.quantity, 0) as current_stock
            FROM items i
            LEFT JOIN inventory inv ON (
                inv.item_id = i.id 
                AND inv.user_id = %s 
                AND inv.is_active = TRUE
            )
            WHERE i.user_id = %s
            GROUP BY i.id, i.name, i.sale_price, i.quantity
            HAVING COALESCE(SUM(inv.current_stock), i.quantity, 0) > 0
            ORDER BY i.name
        """, (user_id, user_id))
        
        rows = cur.fetchall()
        inv = {}
        for row in rows:
            item_id, name, sale_price, current_stock = row
            if name:
                stock_value = int(current_stock or 0)
                # Include items with stock > 0 (from inventory table or Item.quantity fallback)
                if stock_value > 0:
                    inv[name.lower()] = {
                        "id": item_id,
                        "name": name,
                        "sale_price": float(sale_price or 0),
                        "current_stock": stock_value
                    }
                    # Note: Stock comes from inventory table if records exist, otherwise from Item.stock_quantity
                    print(f"  📦 Item: '{name}' (key: '{name.lower()}'), Stock: {stock_value}, Price: {sale_price}")
                else:
                    print(f"  ⚠️ Item: '{name}' has no stock (current_stock: {stock_value}) - skipping")
        
        print(f"✅ Loaded {len(inv)} items with stock from database for user_id {user_id}")
        if len(inv) == 0:
            if item_count > 0 and inv_count == 0:
                print(f"⚠️ Items exist ({item_count}) but no active inventory records found.")
                print(f"   Please create inventory records for items in the inventory table.")
            elif item_count == 0:
                print(f"⚠️ No items found for user_id {user_id}. Please add items first.")
            else:
                print(f"⚠️ Items exist but none have stock > 0. Please add stock to inventory.")
        return inv
        
    except Exception as e:
        print(f"❌ Error loading inventory from database: {e}")
        import traceback
        traceback.print_exc()
        return {}
    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()

# Parse voice commands like "2 kg sugar" or "two packets parle g"
NUM_WORDS = {
    'one':1,'two':2,'three':3,'four':4,'five':5,'six':6,'seven':7,'eight':8,'nine':9,'ten':10,
    'एक':1,'दो':2,'दोन':2,'तीन':3,'चार':4,'पाँच':5,'पाच':5,'सहा':6,'सात':7,'आठ':8,'नऊ':9,'दहा':10
}

def parse_item_command(text):
    """
    Parse spoken or typed product input like:
      - '2 kg sugar'
      - 'sugar 2 kg'
      - 'rice 1kg'
      - 'two packets parle g'
      - 'एक किलो चावल'
    Returns: (product_name, quantity)
    """
    text = text.lower().strip()

    # Convert common number words to digits
    for word, num in NUM_WORDS.items():
        if re.search(rf'\b{word}\b', text):
            text = re.sub(rf'\b{word}\b', str(num), text)

    # Default quantity
    qty = 1

    # Pattern 1: number before product e.g. "2 kg sugar" or "2 sugar"
    m1 = re.match(r'(\d+(?:\.\d+)?)\s*(?:[a-zA-Z\u0900-\u097F]+)?\s+(.*)', text)
    if m1:
        qty = float(m1.group(1))
        product = m1.group(2).strip()
        return product, qty

    # Pattern 2: number after product e.g. "sugar 2 kg" or "rice 1kg"
    m2 = re.match(r'(.*?)(\d+(?:\.\d+)?)(?:\s*[a-zA-Z\u0900-\u097F]*)$', text)
    if m2:
        product = m2.group(1).strip()
        qty = float(m2.group(2))
        return product, qty

    # Fallback: no number found → treat whole text as product
    return text, qty

def generate_invoice_number():
    return f"INV{int(time.time())}"

def save_invoice_to_db(cart, total_amount, lang_code='hi-IN', user_id=None):
    """Save invoice using backend API with fallback to direct database operations"""
    try:
        # Try backend API first
        if invoice_api or initialize_backend_api():
            try:
                # Prepare invoice data
                invoice_data = {
                    "customer_id": None,  # No customer for now
                    "items": [
                        {
                            "item_id": item['item_id'],
                            "quantity": item['qty'],
                            "price": item['unit_price'],
                            "amount": item['amount']
                        }
                        for item in cart
                    ],
                    "total_amount": total_amount,
                    "tax_amount": 0,
                    "grand_total": total_amount
                }

                # Create invoice via API
                response = invoice_api.create_invoice(invoice_data)
                if response and 'data' in response:
                    invoice_number = response['data'].get('invoice_number')
                    if invoice_number:
                        print(f"✅ Invoice {invoice_number} created successfully via API")

                        # Save JSON locally for backup
                        try:
                            os.makedirs("bills", exist_ok=True)
                            json_path = os.path.join("bills", f"{invoice_number}.json")
                            bill_data = {
                                "invoice_no": invoice_number,
                                "items": cart,
                                "total_amount": float(total_amount),
                                "created_at": datetime.now().isoformat()
                            }
                            with open(json_path, "w", encoding="utf-8") as f:
                                json.dump(bill_data, f, indent=2, ensure_ascii=False)
                            print(f"✅ Bill JSON saved to {json_path}")
                        except Exception as e:
                            print("⚠️ Could not save JSON backup:", e)

                        return invoice_number

            except Exception as api_error:
                print(f"⚠️ API failed, falling back to direct database operations: {api_error}")

        # Fallback: Direct database operations
        print("🔄 Using direct database operations...")
        return save_invoice_to_db_direct(cart, total_amount, lang_code, user_id)

    except Exception as e:
        print(f"❌ Error saving invoice: {e}")
        error_msg = {
            'hi-IN': "बिल सहेजने में त्रुटि हुई।",
            'mr-IN': "बिल सेव्ह करताना त्रुटी आली।",
            'en-IN': "Error saving bill."
        }
        speak(error_msg[lang_code], lang_code)
        return None


def save_invoice_to_db_direct(cart, total_amount, lang_code='hi-IN', user_id=None):
    """
    Direct database operations when API is not available.
    Matches backend Invoice and InvoiceItem model structure.
    """
    conn = None
    cur = None

    try:
        conn = get_db_connection()
        cur = conn.cursor()

        # Generate invoice number
        invoice_number = generate_invoice_number()
        if user_id is None:
            user_id = get_current_user_id()
        current_date = datetime.now().date()

        # Calculate tax amounts (assuming 0% tax for voice billing for now)
        tax_amount = 0
        grand_total = total_amount
        paid_amount = 0
        remaining_amount = grand_total
        status = 'PENDING'

        # Insert invoice matching Invoice model structure
        cur.execute("""
            INSERT INTO invoices (
                invoice_number, 
                date, 
                total_amount, 
                tax_amount, 
                paid_amount,
                remaining_amount,
                status,
                grand_total, 
                user_id,
                created_at
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
            RETURNING id
        """, (
            invoice_number, 
            current_date,
            total_amount, 
            tax_amount, 
            paid_amount,
            remaining_amount,
            status,
            grand_total, 
            user_id
        ))

        invoice_id = cur.fetchone()[0]

        # Insert invoice items matching InvoiceItem model structure
        for item in cart:
            # Get item details for HSN code and tax info if available
            cur.execute("""
                SELECT hsn_sac_code, tax_rate, tax_type
                FROM items
                WHERE id = %s
            """, (item['item_id'],))
            
            item_details = cur.fetchone()
            hsn_code = item_details[0] if item_details and item_details[0] else None
            tax_rate = float(item_details[1]) if item_details and item_details[1] else 0
            tax_type = item_details[2] if item_details and item_details[2] else None
            
            # Calculate amounts (simplified - no GST breakdown for now)
            quantity = item['qty']
            price = item['unit_price']
            taxable_amount = quantity * price
            total_item_amount = item['amount']
            
            # For now, set all tax amounts to 0 (can be enhanced later)
            cgst_amount = 0
            sgst_amount = 0
            igst_amount = 0
            tax = 0  # Legacy field
            
            # Insert invoice item matching InvoiceItem model structure
            cur.execute("""
                INSERT INTO invoice_items (
                    invoice_id, 
                    item_id, 
                    item_name, 
                    quantity, 
                    price,
                    hsn_code,
                    gst_rate,
                    tax_type,
                    taxable_amount,
                    cgst_amount,
                    sgst_amount,
                    igst_amount,
                    total_amount,
                    tax
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                invoice_id, 
                item['item_id'], 
                item['name'], 
                quantity, 
                price,
                hsn_code,
                tax_rate,
                tax_type,
                taxable_amount,
                cgst_amount,
                sgst_amount,
                igst_amount,
                total_item_amount,
                tax
            ))

            # Update inventory stock
            # Match Inventory model: @Table(name = "inventory") with item_id, user_id, current_stock, is_active
            # Strategy: Check both inventory table and items.quantity as fallback
            #   1. If inventory records exist: update inventory table
            #   2. If no inventory records: update items.quantity or create inventory record
            
            # First, check if inventory records exist
            cur.execute("""
                SELECT COALESCE(SUM(current_stock), 0), COUNT(*)
                FROM inventory
                WHERE item_id = %s 
                  AND user_id = %s
                  AND is_active = TRUE
            """, (item['item_id'], user_id))
            inv_result = cur.fetchone()
            inventory_stock = inv_result[0] or 0
            inventory_count = inv_result[1] or 0
            
            # Get Item.quantity as fallback
            cur.execute("""
                SELECT quantity
                FROM items
                WHERE id = %s AND user_id = %s
            """, (item['item_id'], user_id))
            item_result = cur.fetchone()
            item_quantity = item_result[0] if item_result else 0
            
            # Total available stock = inventory stock OR item quantity (whichever is available)
            total_stock = inventory_stock if inventory_count > 0 else item_quantity
            
            if total_stock < quantity:
                raise Exception(
                    f"Insufficient stock for item {item['name']}. "
                    f"Requested: {quantity}, Available: {total_stock}"
                )
            
            # Update stock based on what exists
            if inventory_count > 0:
                # Update inventory record with highest stock first
                cur.execute("""
                    UPDATE inventory
                    SET current_stock = current_stock - %s, 
                        last_updated = CURRENT_TIMESTAMP
                    WHERE id = (
                        SELECT id
                        FROM inventory
                        WHERE item_id = %s 
                          AND user_id = %s
                          AND is_active = TRUE
                          AND current_stock >= %s
                        ORDER BY current_stock DESC
                        LIMIT 1
                    )
                """, (quantity, item['item_id'], user_id, quantity))
                
                if cur.rowcount == 0:
                    raise Exception(
                        f"Failed to update inventory for item {item['name']}. "
                        f"This should not happen after stock check."
                    )
            else:
                # No inventory records exist - update items.quantity
                cur.execute("""
                    UPDATE items
                    SET quantity = quantity - %s,
                        last_updated = CURRENT_TIMESTAMP
                    WHERE id = %s AND user_id = %s AND quantity >= %s
                """, (quantity, item['item_id'], user_id, quantity))
                
                if cur.rowcount == 0:
                    raise Exception(
                        f"Failed to update stock for item {item['name']}. "
                        f"Insufficient quantity in items table."
                    )
                
                # Optionally create an inventory record for future tracking
                # (This ensures future operations use inventory table)
                try:
                    cur.execute("""
                        INSERT INTO inventory (
                            item_id, user_id, opening_stock, current_stock, 
                            is_active, created_date, last_updated
                        )
                        SELECT 
                            %s, %s, 
                            (SELECT quantity FROM items WHERE id = %s),
                            (SELECT quantity FROM items WHERE id = %s),
                            TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
                        WHERE NOT EXISTS (
                            SELECT 1 FROM inventory 
                            WHERE item_id = %s AND user_id = %s AND is_active = TRUE
                        )
                    """, (item['item_id'], user_id, item['item_id'], item['item_id'], item['item_id'], user_id))
                except Exception as e:
                    # If inventory creation fails, it's not critical - items.quantity was updated
                    print(f"⚠️ Could not create inventory record (non-critical): {e}")

        conn.commit()
        print(f"✅ Invoice {invoice_number} saved successfully to database!")

        # Save JSON locally for backup
        try:
            os.makedirs("bills", exist_ok=True)
            json_path = os.path.join("bills", f"{invoice_number}.json")
            bill_data = {
                "invoice_no": invoice_number,
                "items": cart,
                "total_amount": float(total_amount),
                "grand_total": float(grand_total),
                "tax_amount": float(tax_amount),
                "created_at": datetime.now().isoformat()
            }
            with open(json_path, "w", encoding="utf-8") as f:
                json.dump(bill_data, f, indent=2, ensure_ascii=False)
            print(f"✅ Bill JSON saved to {json_path}")
        except Exception as e:
            print("⚠️ Could not save JSON backup:", e)

        return invoice_number

    except Exception as e:
        if conn:
            conn.rollback()
        print(f"❌ Error in direct database operations: {e}")
        import traceback
        traceback.print_exc()
        raise
    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()

def run_billing_session(lang_code='hi-IN', user_id=None):
    """
    One billing session: voice-driven add items, finalize, and save to invoices table
    """
    inventory = load_inventory_to_dict(user_id)
    if not inventory:
        speak("Inventory is empty. Please add items first.", lang_code)
        return

    speak("Billing session started. Say items one by one. Say 'finish' when done.", lang_code)
    cart = []

    while True:
        user = listen(lang_code, "Please say product and quantity (or say finish).")
        if not user:
            continue

        # If user says finish, stop taking items
        if any(w in user for w in ["finish", "done", "complete", "समाप्त", "नहीं"]):
            break

        product_text, qty = parse_item_command(user)
        product_key = product_text.lower()

        # Try direct or fuzzy match
        selected = None
        if product_key in inventory:
            selected = inventory[product_key]
        else:
            for name, info in inventory.items():
                if product_key in name or name.startswith(product_key.split()[0]):
                    selected = info
                    break

        if not selected:
            speak(f"Item {product_text} not found in inventory.", lang_code)
            continue
            
        # Check stock availability
        if selected['current_stock'] < qty:
            speak(f"Only {selected['current_stock']} units of {selected['name']} available.", lang_code)
            continue

        unit_price = selected['sale_price']
        amount = unit_price * float(qty)
        cart.append({
            "item_id": selected['id'],
            "name": selected['name'],
            "qty": qty,
            "unit_price": unit_price,
            "amount": amount
        })

        speak(f"Added {qty} of {selected['name']} at {unit_price} each. Subtotal {amount}.", lang_code)

    # Finalize and save invoice
    if not cart:
        speak("No items added. Canceling billing.", lang_code)
        return

    total = sum(x['amount'] for x in cart)
    
    # Save to invoices table and update inventory
    invoice_no = save_invoice_to_db(cart, total, lang_code, user_id)
    
    if invoice_no:
        speak(f"Billing completed. Total amount is {total}.", lang_code)
        print(f"✅ Invoice {invoice_no} saved successfully! Total: {total}")
        
        # Save JSON locally for backup
        try:
            os.makedirs("bills", exist_ok=True)
            json_path = os.path.join("bills", f"{invoice_no}.json")
            bill_data = {
                "invoice_no": invoice_no,
                "items": cart,
                "total_amount": float(total),
                "created_at": datetime.now().isoformat()
            }
            with open(json_path, "w", encoding="utf-8") as f:
                json.dump(bill_data, f, indent=2, ensure_ascii=False)
            print(f"✅ Bill JSON saved to {json_path}")
        except Exception as e:
            print("⚠️ Could not save JSON backup:", e)
    else:
        speak("Failed to save the bill. Please try again.", lang_code)

# Cell 4 - Unified main menu loop  → Billing Only Version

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
        if "english" in ans or "अنگ्रेज़ी" in ans or "इंग्रजी" in ans:
            return 'en-IN'
        speak("Invalid choice. Please say Hindi, Marathi or English.", 'en-IN')


def main_menu_loop():
    """
    Billing-only continuous voice menu.
    Runs until user says 'exit/bye/done/complete' in any supported language.
    """
    lang = choose_language_voice()
    speak("Billing menu started.", lang)

    while True:
        ans = listen(lang, "Say Billing to start or Exit to stop.")
        if not ans:
            continue

        # exit commands in multiple languages
        exit_keywords = ["exit","done","bye","complete",
                         "समाप्त","खतम","बंद","नाही","थांब","निघतो","बाय",
                         "गुडबाय","ख़त्म","अलविदा"]

        if any(word in ans.lower() for word in exit_keywords):
            speak("Exiting billing system, Thank you!", lang)
            break

        # Billing Only
        if any(w in ans.lower() for w in ["billing","bill","बिल","बिलिंग"]):
            speak("Opening billing panel.", lang)
            run_billing_session(lang)   # 🔥 Billing Function Only Call
            continue

        # No inventory allowed
        speak("Only billing is enabled here. Please say Billing or Exit.", lang)


# Run this function for Billing only mode (only when run directly, not when imported)
if __name__ == "__main__":
    main_menu_loop()
