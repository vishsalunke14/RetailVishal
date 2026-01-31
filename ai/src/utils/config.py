"""
Configuration Management
Loads configuration from environment variables and .env file
"""

import os
from typing import Optional
from pathlib import Path
from dotenv import load_dotenv


class Config:
    """Application configuration"""
    
    def __init__(self, env_file: Optional[str] = None):
        """
        Initialize configuration
        
        Args:
            env_file: Path to .env file (defaults to .env in project root)
        """
        # Load environment variables from .env file
        if env_file:
            load_dotenv(env_file)
        else:
            # Try to find .env in current directory or parent directories
            current_dir = Path.cwd()
            env_path = current_dir / '.env'
            
            if not env_path.exists():
                # Try ai/.env
                env_path = current_dir / 'ai' / '.env'
            
            if not env_path.exists():
                # Try parent directory
                env_path = current_dir.parent / '.env'
            
            if env_path.exists():
                load_dotenv(env_path)
        
        # Backend API configuration
        self.backend_url = os.getenv(
            'BACKEND_API_URL',
            'http://localhost:8080'
        )
        
        # Authentication configuration
        self.ai_service_username = os.getenv(
            'AI_SERVICE_USERNAME',
            'admin'
        )
        self.ai_service_password = os.getenv(
            'AI_SERVICE_PASSWORD',
            'admin123'
        )
        
        # Database configuration (for reference, not used directly)
        self.db_name = os.getenv('DB_NAME', 'newTti')
        self.db_user = os.getenv('DB_USER', 'postgres')
        self.db_password = os.getenv('DB_PASSWORD', 'root')
        self.db_host = os.getenv('DB_HOST', 'localhost')
        self.db_port = os.getenv('DB_PORT', '5432')
        
        # Application settings
        self.default_language = os.getenv('DEFAULT_LANGUAGE', 'en-IN')
        self.log_level = os.getenv('LOG_LEVEL', 'INFO')
        self.request_timeout = int(os.getenv('REQUEST_TIMEOUT', '30'))
        
        # WebSocket settings (for FastAPI server)
        self.websocket_host = os.getenv('WEBSOCKET_HOST', '0.0.0.0')
        self.websocket_port = int(os.getenv('WEBSOCKET_PORT', '8000'))
        
        # Feature flags
        self.enable_tts = os.getenv('ENABLE_TTS', 'true').lower() == 'true'
        self.enable_voice_input = os.getenv('ENABLE_VOICE_INPUT', 'true').lower() == 'true'
    
    def validate(self) -> bool:
        """
        Validate configuration
        
        Returns:
            True if configuration is valid
        """
        # Check required fields
        if not self.backend_url:
            print("❌ BACKEND_API_URL is not set")
            return False
        
        if not self.ai_service_username or not self.ai_service_password:
            print("❌ AI service credentials not set")
            return False
        
        return True
    
    def print_config(self) -> None:
        """Print current configuration (masks sensitive data)"""
        print("\n" + "="*60)
        print("AI MODULE CONFIGURATION")
        print("="*60)
        print(f"Backend URL:        {self.backend_url}")
        print(f"AI Username:        {self.ai_service_username}")
        print(f"AI Password:        {'*' * len(self.ai_service_password)}")
        print(f"Default Language:   {self.default_language}")
        print(f"Log Level:          {self.log_level}")
        print(f"Request Timeout:    {self.request_timeout}s")
        print(f"WebSocket Host:     {self.websocket_host}")
        print(f"WebSocket Port:     {self.websocket_port}")
        print(f"TTS Enabled:        {self.enable_tts}")
        print(f"Voice Input:        {self.enable_voice_input}")
        print("="*60 + "\n")
    
    @staticmethod
    def create_env_template(output_path: str = '.env.example') -> None:
        """
        Create .env template file
        
        Args:
            output_path: Output file path
        """
        template = """# AI Module Configuration

# Backend API Settings
BACKEND_API_URL=http://localhost:8080

# AI Service Authentication
AI_SERVICE_USERNAME=admin
AI_SERVICE_PASSWORD=admin123

# Database Settings (for reference only - AI uses backend APIs)
DB_NAME=newTti
DB_USER=postgres
DB_PASSWORD=root
DB_HOST=localhost
DB_PORT=5432

# Application Settings
DEFAULT_LANGUAGE=en-IN
LOG_LEVEL=INFO
REQUEST_TIMEOUT=30

# WebSocket Server Settings
WEBSOCKET_HOST=0.0.0.0
WEBSOCKET_PORT=8000

# Feature Flags
ENABLE_TTS=true
ENABLE_VOICE_INPUT=true
"""
        
        with open(output_path, 'w') as f:
            f.write(template)
        
        print(f"✅ Created environment template: {output_path}")
        print("   Copy this to .env and update with your values")

