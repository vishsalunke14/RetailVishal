"""
Inventory Service
Handles voice-driven inventory management using backend APIs
"""

import logging
from typing import Optional
from ..core.speech import SpeechManager
from ..core.language import LanguageManager
from ..core.parser import CommandParser
from ..api.item_api import ItemAPI
from ..api.inventory_api import InventoryAPI


logger = logging.getLogger(__name__)


class InventoryService:
    """Voice-driven inventory service"""
    
    def __init__(
        self,
        speech: SpeechManager,
        language: LanguageManager,
        parser: CommandParser,
        item_api: ItemAPI,
        inventory_api: InventoryAPI
    ):
        """
        Initialize inventory service
        
        Args:
            speech: Speech manager
            language: Language manager
            parser: Command parser
            item_api: Item API client
            inventory_api: Inventory API client
        """
        self.speech = speech
        self.language = language
        self.parser = parser
        self.item_api = item_api
        self.inventory_api = inventory_api
    
    def add_item(self, lang_code: str = 'hi-IN') -> Optional[int]:
        """
        Add a new item via voice
        
        Args:
            lang_code: Language code
            
        Returns:
            Item ID if successful, None otherwise
        """
        logger.info("Starting add item workflow")
        
        # Language-specific messages
        messages = {
            'ask_name': {
                'hi-IN': 'कृपया आइटम का नाम बोलें।',
                'mr-IN': 'कृपया आयटमचे नाव बोला।',
                'en-IN': 'Please say the item name.'
            },
            'ask_purchase_price': {
                'hi-IN': 'कृपया खरीद मूल्य बोलें।',
                'mr-IN': 'कृपया खरेदी किंमत बोला.',
                'en-IN': 'Please say the purchase price.'
            },
            'ask_sale_price': {
                'hi-IN': 'कृपया बिक्री मूल्य बोलें।',
                'mr-IN': 'कृपया विक्री किंमत बोला.',
                'en-IN': 'Please say the sale price.'
            },
            'ask_stock': {
                'hi-IN': 'कृपया स्टॉक की मात्रा बोलें।',
                'mr-IN': 'कृपया स्टॉकची संख्या बोला.',
                'en-IN': 'Please say the stock quantity.'
            },
            'invalid_number': {
                'hi-IN': 'कृपया वैध संख्या बोलें।',
                'mr-IN': 'कृपया वैध संख्या बोला.',
                'en-IN': 'Please say a valid number.'
            },
            'success': {
                'hi-IN': 'आइटम सफलतापूर्वक जोड़ा गया।',
                'mr-IN': 'आयटम यशस्वीरीत्या जोडला गेला.',
                'en-IN': 'Item added successfully.'
            },
            'error': {
                'hi-IN': 'आइटम जोड़ने में त्रुटि। कृपया पुनः प्रयास करें।',
                'mr-IN': 'आयटम जोडताना त्रुटी. कृपया पुन्हा प्रयत्न करा.',
                'en-IN': 'Error adding item. Please try again.'
            }
        }
        
        # Get item name
        name = None
        while not name:
            name = self.speech.listen(
                lang_code,
                messages['ask_name'][lang_code]
            )
        
        # Get purchase price
        purchase_price = None
        while purchase_price is None:
            price_input = self.speech.listen(
                lang_code,
                messages['ask_purchase_price'][lang_code]
            )
            if price_input:
                purchase_price = self.parser.parse_price(price_input)
                if purchase_price is None:
                    self.speech.speak(
                        messages['invalid_number'][lang_code],
                        lang_code
                    )
        
        # Get sale price
        sale_price = None
        while sale_price is None:
            price_input = self.speech.listen(
                lang_code,
                messages['ask_sale_price'][lang_code]
            )
            if price_input:
                sale_price = self.parser.parse_price(price_input)
                if sale_price is None:
                    self.speech.speak(
                        messages['invalid_number'][lang_code],
                        lang_code
                    )
        
        # Get stock quantity
        stock_quantity = None
        while stock_quantity is None:
            stock_input = self.speech.listen(
                lang_code,
                messages['ask_stock'][lang_code]
            )
            if stock_input:
                stock_quantity = self.parser.parse_quantity(stock_input)
                if stock_quantity is None:
                    self.speech.speak(
                        messages['invalid_number'][lang_code],
                        lang_code
                    )
        
        # Create item with inventory via backend
        try:
            # Use inventory API to create both item and inventory in one call
            # This is the correct way as per backend schema
            
            # Get user ID from auth manager
            # For now, we'll need to pass it from the calling context
            # TODO: Get from auth manager properly
            user_id = 1  # Default for now
            
            inventory_data = {
                'itemName': name,
                'purchasePrice': purchase_price,
                'salePrice': sale_price,
                'quantity': 1,  # Item quantity (always 1 in items table)
                'openingStock': stock_quantity,  # Actual stock in inventory table
                'currentStock': stock_quantity,  # Same as opening stock
                'userId': user_id
            }
            
            # Create item + inventory via inventory endpoint
            result = self.inventory_api.create_item_with_inventory(inventory_data)
            
            # Extract item ID from response
            # Response structure: {id: inventory_id, item: {id: item_id, ...}, ...}
            item_id = None
            if 'item' in result and isinstance(result['item'], dict):
                item_id = result['item'].get('id')
            elif 'itemId' in result:
                item_id = result['itemId']
            
            if not item_id:
                logger.warning(f"Could not extract item ID from response: {result}")
                # Try to get from item name
                items = self.item_api.search_items(name)
                if items:
                    item_id = items[0].get('id')
            
            # Confirm success
            self.speech.speak(messages['success'][lang_code], lang_code)
            
            logger.info(f"Item and inventory created successfully. Item ID: {item_id}")
            return item_id
            
        except Exception as e:
            logger.error(f"Error creating item with inventory: {e}")
            logger.error(f"Error details: {str(e)}")
            self.speech.speak(messages['error'][lang_code], lang_code)
            return None
    
    def view_inventory(self, lang_code: str = 'hi-IN') -> None:
        """
        View inventory via voice
        
        Args:
            lang_code: Language code
        """
        logger.info("Viewing inventory")
        
        messages = {
            'empty': {
                'hi-IN': 'इन्वेंटरी खाली है।',
                'mr-IN': 'इन्व्हेंटरी रिकामी आहे.',
                'en-IN': 'Inventory is empty.'
            },
            'total_items': {
                'hi-IN': 'कुल {} आइटम हैं।',
                'mr-IN': 'एकूण {} आयटम आहेत.',
                'en-IN': 'Total {} items.'
            },
            'error': {
                'hi-IN': 'इन्वेंटरी देखने में त्रुटि।',
                'mr-IN': 'इन्व्हेंटरी पाहताना त्रुटी.',
                'en-IN': 'Error viewing inventory.'
            }
        }
        
        try:
            items = self.item_api.get_all_items()
            
            if not items:
                self.speech.speak(messages['empty'][lang_code], lang_code)
                return
            
            # Print to console
            print("\n📦 INVENTORY LIST")
            print("-" * 80)
            for item in items:
                print(f"ID: {item.get('id')}, "
                      f"Name: {item.get('name')}, "
                      f"Price: {item.get('salePrice')}, "
                      f"Stock: {item.get('stockQuantity')}")
            print("-" * 80)
            
            # Speak summary
            self.speech.speak(
                messages['total_items'][lang_code].format(len(items)),
                lang_code
            )
            
        except Exception as e:
            logger.error(f"Error viewing inventory: {e}")
            self.speech.speak(messages['error'][lang_code], lang_code)

