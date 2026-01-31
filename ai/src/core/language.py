"""
Language Management Module
Handles multi-language support and translations
"""

from typing import Dict, Optional


class LanguageManager:
    """Manages multi-language support for the voice interface"""
    
    # Supported languages
    SUPPORTED_LANGUAGES = {
        'hi-IN': 'Hindi',
        'mr-IN': 'Marathi',
        'en-IN': 'English'
    }
    
    # Language detection keywords
    LANGUAGE_KEYWORDS = {
        'hi-IN': ['hindi', 'हिंदी', 'हिन्दी'],
        'mr-IN': ['marathi', 'मराठी'],
        'en-IN': ['english', 'अंग्रेज़ी', 'इंग्रजी', 'इंग्लिश']
    }
    
    # Exit keywords in all languages
    EXIT_KEYWORDS = [
        'exit', 'done', 'bye', 'complete',
        'समाप्त', 'खतम', 'बंद', 'नाही', 'थांब', 
        'निघतो', 'बाय', 'गुडबाय', 'ख़त्म', 'अलविदा'
    ]
    
    # Billing keywords
    BILLING_KEYWORDS = [
        'billing', 'bill', 'invoice', 'sale',
        'बिल', 'बिलिंग', 'चालान', 'बिक्री', 'विक्री'
    ]
    
    # Inventory keywords
    INVENTORY_KEYWORDS = [
        'inventory', 'stock', 'add item', 'add',
        'इन्वेंटरी', 'स्टॉक', 'आइटम जोड़ो', 'नवीन', 
        'सामान भरा', 'माल'
    ]
    
    # Finish keywords
    FINISH_KEYWORDS = [
        'finish', 'done', 'complete', 'no more',
        'समाप्त', 'खतम', 'बस', 'नहीं', 'पूर्ण'
    ]
    
    # Messages in different languages
    MESSAGES = {
        'choose_language': {
            'hi-IN': 'कृपया अपनी भाषा चुनें: हिंदी, मराठी या अंग्रेज़ी।',
            'mr-IN': 'कृपया तुमची भाषा निवडा: हिंदी, मराठी किंवा इंग्रजी.',
            'en-IN': 'Choose your language: Hindi, Marathi or English.'
        },
        'invalid_language': {
            'hi-IN': 'अमान्य विकल्प। कृपया हिंदी, मराठी या अंग्रेज़ी बोलें।',
            'mr-IN': 'अवैध पर्याय. कृपया हिंदी, मराठी किंवा इंग्रजी बोला.',
            'en-IN': 'Invalid choice. Please say Hindi, Marathi or English.'
        },
        'main_menu': {
            'hi-IN': 'मुख्य मेनू। बिलिंग या इन्वेंटरी बोलें, या बाहर निकलने के लिए एग्जिट बोलें।',
            'mr-IN': 'मुख्य मेनू. बिलिंग किंवा इन्व्हेंटरी बोला, किंवा बाहेर पडण्यासाठी एक्झिट बोला.',
            'en-IN': 'Main menu. Say Billing or Inventory, or say Exit to quit.'
        },
        'goodbye': {
            'hi-IN': 'धन्यवाद! फिर मिलेंगे।',
            'mr-IN': 'धन्यवाद! पुन्हा भेटू.',
            'en-IN': 'Thank you! Goodbye.'
        },
        'error': {
            'hi-IN': 'त्रुटि हुई। कृपया पुनः प्रयास करें।',
            'mr-IN': 'त्रुटी आली. कृपया पुन्हा प्रयत्न करा.',
            'en-IN': 'An error occurred. Please try again.'
        },
        'backend_error': {
            'hi-IN': 'बैकएंड से कनेक्ट नहीं हो पा रहा। कृपया बाद में प्रयास करें।',
            'mr-IN': 'बॅकएंडशी कनेक्ट करू शकत नाही. कृपया नंतर प्रयत्न करा.',
            'en-IN': 'Cannot connect to backend. Please try again later.'
        },
        'authentication_failed': {
            'hi-IN': 'प्रमाणीकरण विफल। कृपया फिर से लॉगिन करें।',
            'mr-IN': 'प्रमाणीकरण अयशस्वी. कृपया पुन्हा लॉगिन करा.',
            'en-IN': 'Authentication failed. Please login again.'
        }
    }
    
    def __init__(self, default_lang: str = 'en-IN'):
        """
        Initialize language manager
        
        Args:
            default_lang: Default language code
        """
        self.current_languageult_lang
    
    def detect_language(self, text: str) -> Optional[str]:
        """
        Detect language from user input
        
        Args:
            text: User input text
            
        Returns:
            Language code or None if not detected
        """
        text_lower = text.lower()
        
        for lang_code, keywords in self.LANGUAGE_KEYWORDS.items():
            if any(keyword in text_lower for keyword in keywords):
                return lang_code
        
        return None
    
    def get_message(self, key: str, lang_code: Optional[str] = None) -> str:
        """
        Get translated message
        
        Args:
            key: Message key
            lang_code: Language code (uses current if not provided)
            
        Returns:
            Translated message
        """
        lang = lang_code or self.current_language
        
        if key in self.MESSAGES and lang in self.MESSAGES[key]:
            return self.MESSAGES[key][lang]
        
        # Fallback to English
        if key in self.MESSAGES and 'en-IN' in self.MESSAGES[key]:
            return self.MESSAGES[key]['en-IN']
        
        return f"[Missing translation: {key}]"
    
    def is_exit_command(self, text: str) -> bool:
        """Check if text contains exit command"""
        text_lower = text.lower()
        return any(keyword in text_lower for keyword in self.EXIT_KEYWORDS)
    
    def is_billing_command(self, text: str) -> bool:
        """Check if text contains billing command"""
        text_lower = text.lower()
        return any(keyword in text_lower for keyword in self.BILLING_KEYWORDS)
    
    def is_inventory_command(self, text: str) -> bool:
        """Check if text contains inventory command"""
        text_lower = text.lower()
        return any(keyword in text_lower for keyword in self.INVENTORY_KEYWORDS)
    
    def is_finish_command(self, text: str) -> bool:
        """Check if text contains finish command"""
        text_lower = text.lower()
        return any(keyword in text_lower for keyword in self.FINISH_KEYWORDS)
    
    def set_language(self, lang_code: str) -> bool:
        """
        Set current language
        
        Args:
            lang_code: Language code to set
            
        Returns:
            True if successful, False if invalid
        """
        if lang_code in self.SUPPORTED_LANGUAGES:
            self.current_language = lang_code
            return True
        return False
    
    def get_current_language(self) -> str:
        """Get current language code"""
        return self.current_language

