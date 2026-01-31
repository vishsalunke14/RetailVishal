"""
Billing Service
Handles voice-driven billing workflow using backend APIs
"""

import logging
from typing import List, Dict, Any, Optional
from ..core.speech import SpeechManager
from ..core.language import LanguageManager
from ..core.parser import CommandParser
from ..api.invoice_api import InvoiceAPI
from ..api.item_api import ItemAPI
from ..api.inventory_api import InventoryAPI


logger = logging.getLogger(__name__)


class BillingService:
    """Voice-driven billing service"""
    
    def __init__(
        self,
        speech: SpeechManager,
        language: LanguageManager,
        parser: CommandParser,
        invoice_api: InvoiceAPI,
        item_api: ItemAPI,
        inventory_api: InventoryAPI
    ):
        """
        Initialize billing service
        
        Args:
            speech: Speech manager
            language: Language manager
            parser: Command parser
            invoice_api: Invoice API client
            item_api: Item API client
            inventory_api: Inventory API client
        """
        self.speech = speech
        self.language = language
        self.parser = parser
        self.invoice_api = invoice_api
        self.item_api = item_api
        self.inventory_api = inventory_api
    
    def run_billing_session(self, lang_code: str = 'hi-IN') -> Optional[str]:
        """
        Run a complete billing session
        
        Args:
            lang_code: Language code
            
        Returns:
            Invoice number if successful, None otherwise
        """
        logger.info("Starting billing session")
        
        # Get language-specific messages
        messages = {
            'start': {
                'hi-IN': 'बिलिंग शुरू हुई। एक-एक करके आइटम बोलें। समाप्त करने के लिए फिनिश बोलें।',
                'mr-IN': 'बिलिंग सुरू झाली. एक एक करून आयटम बोला. संपवण्यासाठी फिनिश बोला.',
                'en-IN': 'Billing started. Say items one by one. Say finish when done.'
            },
            'add_item': {
                'hi-IN': 'कृपया उत्पाद और मात्रा बोलें, या फिनिश बोलें।',
                'mr-IN': 'कृपया उत्पाद आणि प्रमाण बोला, किंवा फिनिश बोला.',
                'en-IN': 'Please say product and quantity, or say finish.'
            },
            'item_not_found': {
                'hi-IN': 'आइटम {} इन्वेंटरी में नहीं मिला।',
                'mr-IN': 'आयटम {} इन्व्हेंटरीमध्ये सापडला नाही.',
                'en-IN': 'Item {} not found in inventory.'
            },
            'insufficient_stock': {
                'hi-IN': '{} का केवल {} यूनिट उपलब्ध है।',
                'mr-IN': '{} चे फक्त {} युनिट उपलब्ध आहे.',
                'en-IN': 'Only {} units of {} available.'
            },
            'item_added': {
                'hi-IN': '{} की {} यूनिट {} रुपये प्रति यूनिट पर जोड़ी गई। कुल {}।',
                'mr-IN': '{} च्या {} युनिट {} रुपये प्रति युनिट जोडले. एकूण {}.',
                'en-IN': 'Added {} units of {} at {} per unit. Subtotal {}.'
            },
            'no_items': {
                'hi-IN': 'कोई आइटम नहीं जोड़ा गया। बिलिंग रद्द की जा रही है।',
                'mr-IN': 'कोणतेही आयटम जोडले नाही. बिलिंग रद्द केले जात आहे.',
                'en-IN': 'No items added. Canceling billing.'
            },
            'total': {
                'hi-IN': 'बिलिंग पूर्ण। कुल राशि {} रुपये है।',
                'mr-IN': 'बिलिंग पूर्ण. एकूण रक्कम {} रुपये आहे.',
                'en-IN': 'Billing completed. Total amount is {} rupees.'
            },
            'error': {
                'hi-IN': 'बिल सहेजने में त्रुटि। कृपया पुनः प्रयास करें।',
                'mr-IN': 'बिल सेव्ह करताना त्रुटी. कृपया पुन्हा प्रयत्न करा.',
                'en-IN': 'Error saving bill. Please try again.'
            }
        }
        
        # Start billing
        self.speech.speak(messages['start'][lang_code], lang_code)
        
        cart: List[Dict[str, Any]] = []
        
        while True:
            # Listen for item input
            user_input = self.speech.listen(
                lang_code, 
                messages['add_item'][lang_code]
            )
            
            if not user_input:
                continue
            
            # Check if user wants to finish
            if self.language.is_finish_command(user_input):
                break
            
            # Parse item command
            product_name, quantity = self.parser.parse_item_command(user_input)
            
            # Search for item in backend
            try:
                matching_items = self.item_api.search_items(product_name)
                
                if not matching_items:
                    self.speech.speak(
                        messages['item_not_found'][lang_code].format(product_name),
                        lang_code
                    )
                    continue
                
                # Use first matching item
                item = matching_items[0]
                item_id = item['id']
                item_name = item['name']
                sale_price = item.get('salePrice', 0)
                
                # Check stock availability
                if not self.inventory_api.check_stock_availability(item_id, int(quantity)):
                    inventory = self.inventory_api.get_inventory_by_item(item_id)
                    current_stock = inventory.get('currentStock', 0) if inventory else 0
                    
                    self.speech.speak(
                        messages['insufficient_stock'][lang_code].format(
                            current_stock, item_name
                        ),
                        lang_code
                    )
                    continue
                
                # Add to cart
                amount = sale_price * quantity
                cart.append({
                    'itemId': item_id,
                    'quantity': quantity,
                    'price': sale_price
                })
                
                # Confirm addition
                self.speech.speak(
                    messages['item_added'][lang_code].format(
                        quantity, item_name, sale_price, amount
                    ),
                    lang_code
                )
                
            except Exception as e:
                logger.error(f"Error adding item to cart: {e}")
                self.speech.speak(messages['error'][lang_code], lang_code)
        
        # Check if cart is empty
        if not cart:
            self.speech.speak(messages['no_items'][lang_code], lang_code)
            return None
        
        # Calculate total
        total = sum(item['price'] * item['quantity'] for item in cart)
        
        # Create invoice via backend
        try:
            invoice = self.invoice_api.create_quick_invoice(cart)
            invoice_number = invoice.get('invoiceNumber')
            
            # Confirm completion
            self.speech.speak(
                messages['total'][lang_code].format(total),
                lang_code
            )
            
            logger.info(f"Invoice created successfully: {invoice_number}")
            return invoice_number
            
        except Exception as e:
            logger.error(f"Error creating invoice: {e}")
            self.speech.speak(messages['error'][lang_code], lang_code)
            return None

