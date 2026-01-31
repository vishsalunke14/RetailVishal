"""
Command Parser Module
Parses voice commands and extracts structured data
"""

import re
from typing import Tuple, Optional, Dict, Any


class CommandParser:
    """Parses voice commands into structured data"""
    
    # Number word mappings
    NUMBER_WORDS = {
        # English
        'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
        'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
        'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
        'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19,
        'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50,
        'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90,
        'hundred': 100, 'thousand': 1000,
        
        # Hindi
        'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पाच': 5,
        'छह': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'नऊ': 9, 'दस': 10, 'दहा': 10,
        'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15,
        'सोलह': 16, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19,
        'बीस': 20, 'तीस': 30, 'चालीस': 40, 'पचास': 50,
        'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90,
        'सौ': 100, 'हज़ार': 1000, 'हजार': 1000,
        
        # Marathi
        'दोन': 2, 'सहा': 6
    }
    
    def __init__(self):
        """Initialize command parser"""
        pass
    
    def extract_number(self, text: str) -> Optional[float]:
        """
        Extract number from text (handles words and digits)
        
        Args:
            text: Input text
            
        Returns:
            Extracted number or None
        """
        if not text:
            return None
        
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
            if word in self.NUMBER_WORDS:
                value = self.NUMBER_WORDS[word]
                
                if value >= 100:
                    # Handle multipliers (hundred, thousand)
                    if current == 0:
                        current = 1
                    current *= value
                    
                    # If we encounter a smaller multiplier, add current to total
                    if value < last_multiplier:
                        total += current
                        current = 0
                    
                    last_multiplier = value
                else:
                    current += value
            else:
                # Not a number word, stop parsing
                break
        
        total += current
        
        return float(total) if total > 0 else None
    
    def parse_item_command(self, text: str) -> Tuple[str, float]:
        """
        Parse item command like "2 kg sugar" or "three packets rice"
        
        Args:
            text: Voice command text
            
        Returns:
            Tuple of (product_name, quantity)
        """
        text = text.lower().strip()
        
        # Convert number words to digits
        for word, num in self.NUMBER_WORDS.items():
            if re.search(rf'\b{word}\b', text):
                text = re.sub(rf'\b{word}\b', str(num), text)
        
        # Default quantity
        qty = 1.0
        
        # Pattern 1: number before product (e.g., "2 kg sugar", "2 sugar")
        m1 = re.match(r'(\d+(?:\.\d+)?)\s*(?:[a-zA-Z\u0900-\u097F]+)?\s+(.*)', text)
        if m1:
            qty = float(m1.group(1))
            product = m1.group(2).strip()
            return product, qty
        
        # Pattern 2: number after product (e.g., "sugar 2 kg", "rice 1kg")
        m2 = re.match(r'(.*?)(\d+(?:\.\d+)?)(?:\s*[a-zA-Z\u0900-\u097F]*)?$', text)
        if m2:
            product = m2.group(1).strip()
            qty = float(m2.group(2))
            return product, qty
        
        # Fallback: no number found, treat whole text as product
        return text, qty
    
    def validate_number(
        self, 
        text: str, 
        field_name: str,
        min_value: Optional[float] = None,
        max_value: Optional[float] = None
    ) -> Optional[float]:
        """
        Validate and extract number with constraints
        
        Args:
            text: Input text
            field_name: Field name for error messages
            min_value: Minimum allowed value
            max_value: Maximum allowed value
            
        Returns:
            Validated number or None if invalid
        """
        number = self.extract_number(text)
        
        if number is None:
            return None
        
        # Check minimum value
        if min_value is not None and number < min_value:
            return None
        
        # Check maximum value
        if max_value is not None and number > max_value:
            return None
        
        return number
    
    def parse_price(self, text: str) -> Optional[float]:
        """
        Parse price from text
        
        Args:
            text: Input text
            
        Returns:
            Price value or None
        """
        return self.validate_number(text, "price", min_value=0.0)
    
    def parse_quantity(self, text: str) -> Optional[int]:
        """
        Parse quantity from text
        
        Args:
            text: Input text
            
        Returns:
            Quantity value or None
        """
        number = self.validate_number(text, "quantity", min_value=0.0)
        return int(number) if number is not None else None
    
    def parse_phone_number(self, text: str) -> Optional[str]:
        """
        Parse phone number from text
        
        Args:
            text: Input text
            
        Returns:
            Phone number or None
        """
        # Remove spaces and non-digit characters
        digits = re.sub(r'\D', '', text)
        
        # Check if it's a valid phone number (10 digits)
        if len(digits) == 10:
            return digits
        
        return None
    
    def fuzzy_match_item(self, query: str, item_name: str) -> bool:
        """
        Check if query fuzzy matches item name
        
        Args:
            query: Search query
            item_name: Item name to match against
            
        Returns:
            True if matches, False otherwise
        """
        query_lower = query.lower().strip()
        item_lower = item_name.lower().strip()
        
        # Exact match
        if query_lower == item_lower:
            return True
        
        # Contains match
        if query_lower in item_lower or item_lower in query_lower:
            return True
        
        # Word match (any word in query matches any word in item)
        query_words = set(query_lower.split())
        item_words = set(item_lower.split())
        
        if query_words & item_words:  # Intersection
            return True
        
        # Prefix match
        if item_lower.startswith(query_lower) or query_lower.startswith(item_lower):
            return True
        
        return False

