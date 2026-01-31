"""
Main Application Entry Point
Voice-powered retail management system with backend integration
"""

import sys
import logging
from typing import Optional

# Add src to path
sys.path.insert(0, str(__file__).rsplit('/', 2)[0])

from core.speech import SpeechManager
from core.language import LanguageManager
from core.parser import CommandParser
from api.client import BackendClient
from api.auth import AuthManager
from api.invoice_api import InvoiceAPI
from api.item_api import ItemAPI
from api.inventory_api import InventoryAPI
from api.bill_api import BillAPI
from services.billing_service import BillingService
from services.inventory_service import InventoryService
from utils.config import Config
from utils.logger import setup_logging


logger = logging.getLogger(__name__)


class RetailAIApp:
    """Main application class"""
    
    def __init__(self, config: Config):
        """
        Initialize application
        
        Args:
            config: Application configuration
        """
        self.config = config
        
        # Initialize core components
        self.speech = SpeechManager()
        self.language = LanguageManager(config.default_language)
        self.parser = CommandParser()
        
        # Initialize API client
        self.client = BackendClient(
            config.backend_url,
            timeout=config.request_timeout
        )
        
        # Initialize authentication
        self.auth = AuthManager(self.client)
        
        # Initialize API services
        self.invoice_api = InvoiceAPI(self.client)
        self.item_api = ItemAPI(self.client)
        self.inventory_api = InventoryAPI(self.client)
        self.bill_api = BillAPI(self.client)
        
        # Initialize business services
        self.billing_service = BillingService(
            self.speech,
            self.language,
            self.parser,
            self.invoice_api,
            self.item_api,
            self.inventory_api
        )
        
        self.inventory_service = InventoryService(
            self.speech,
            self.language,
            self.parser,
            self.item_api,
            self.inventory_api
        )

        self.bill_service = BillService(
            self.speech,
            self.language,
            self.parser,
            self.bill_api,
            self.item_api,
            self.inventory_api
        )
    
    def authenticate(self) -> bool:
        """
        Authenticate with backend
        
        Returns:
            True if authentication successful
        """
        logger.info("Authenticating with backend...")
        
        success = self.auth.login(
            self.config.ai_service_username,
            self.config.ai_service_password
        )
        
        if success:
            logger.info("✅ Authentication successful")
        else:
            logger.error("❌ Authentication failed")
        
        return success
    
    def choose_language(self) -> str:
        """
        Let user choose language via voice
        
        Returns:
            Selected language code
        """
        self.speech.speak(
            "Choose your language: Hindi, Marathi or English.",
            'en-IN'
        )
        
        while True:
            response = self.speech.listen('en-IN', "Please say your language.")
            
            if not response:
                continue
            
            lang_code = self.language.detect_language(response)
            
            if lang_code:
                self.language.set_language(lang_code)
                return lang_code
            
            self.speech.speak(
                "Invalid choice. Please say Hindi, Marathi or English.",
                'en-IN'
            )
    
    def main_menu(self, lang_code: str) -> None:
        """
        Main menu loop
        
        Args:
            lang_code: Current language code
        """
        logger.info("Starting main menu")
        
        self.speech.speak(
            self.language.get_message('main_menu', lang_code),
            lang_code
        )
        
        while True:
            # Listen for command
            response = self.speech.listen(
                lang_code,
                self.language.get_message('main_menu', lang_code)
            )
            
            if not response:
                continue
            
            # Check for exit
            if self.language.is_exit_command(response):
                self.speech.speak(
                    self.language.get_message('goodbye', lang_code),
                    lang_code
                )
                break
            
            # Check for billing
            if self.language.is_billing_command(response):
                logger.info("Starting billing workflow")

                # Ask what to do
                billing_menu = {
                    'hi-IN': 'इनवॉइस बनाएं या बिल बनाएं?',
                    'mr-IN': 'इनव्हॉइस तयार करा किंवा बिल तयार करा?',
                    'en-IN': 'Create invoice or create bill?'
                }

                action = self.speech.listen(
                    lang_code,
                    billing_menu[lang_code]
                )

                if 'invoice' in action.lower() or 'इनवॉइस' in action or 'इनव्हॉइस' in action:
                    self.billing_service.run_billing_session(lang_code)
                elif 'bill' in action.lower() or 'बिल' in action or 'बिल' in action:
                    self.bill_service.run_bill_session(lang_code)

                continue
            
            # Check for inventory
            if self.language.is_inventory_command(response):
                logger.info("Starting inventory workflow")
                
                # Ask what to do
                inventory_menu = {
                    'hi-IN': 'नया आइटम जोड़ें या इन्वेंटरी देखें?',
                    'mr-IN': 'नवीन आयटम जोडा किंवा इन्व्हेंटरी पहा?',
                    'en-IN': 'Add new item or view inventory?'
                }
                
                action = self.speech.listen(
                    lang_code,
                    inventory_menu[lang_code]
                )
                
                if 'add' in action.lower() or 'जोड़' in action or 'जोडा' in action:
                    self.inventory_service.add_item(lang_code)
                elif 'view' in action.lower() or 'देख' in action or 'पहा' in action:
                    self.inventory_service.view_inventory(lang_code)
                
                continue
            
            # Unknown command
            self.speech.speak(
                "I did not understand. Please say Billing, Inventory, or Exit.",
                lang_code
            )
    
    def run(self) -> None:
        """Run the application"""
        try:
            # Print configuration
            self.config.print_config()
            
            # Check backend health
            logger.info("Checking backend connectivity...")
            if not self.client.health_check():
                logger.warning("⚠️  Backend health check failed")
                logger.warning("   Make sure Spring Boot backend is running")
                logger.warning(f"   Expected at: {self.config.backend_url}")
            else:
                logger.info("✅ Backend is reachable")
            
            # Authenticate
            if not self.authenticate():
                logger.error("Failed to authenticate. Exiting.")
                return
            
            # Choose language
            lang_code = self.choose_language()
            logger.info(f"Language selected: {lang_code}")
            
            # Run main menu
            self.main_menu(lang_code)
            
        except KeyboardInterrupt:
            logger.info("\n👋 Interrupted by user")
        except Exception as e:
            logger.error(f"❌ Application error: {e}", exc_info=True)
        finally:
            # Cleanup
            self.speech.cleanup()
            self.client.close()
            logger.info("Application closed")


def main():
    """Main entry point"""
    print("\n" + "="*60)
    print("🎤 AI RETAIL MANAGEMENT SYSTEM")
    print("   Voice-Powered Billing & Inventory")
    print("="*60 + "\n")
    
    # Load configuration
    config = Config()
    
    # Validate configuration
    if not config.validate():
        print("\n❌ Configuration validation failed")
        print("   Please check your .env file")
        print("\nTo create a template .env file, run:")
        print("   python -c 'from src.utils.config import Config; Config.create_env_template()'")
        sys.exit(1)
    
    # Setup logging
    setup_logging(level=config.log_level)
    
    # Create and run application
    app = RetailAIApp(config)
    app.run()


if __name__ == '__main__':
    main()

