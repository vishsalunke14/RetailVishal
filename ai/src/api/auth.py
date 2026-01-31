"""
Authentication Manager
Handles JWT authentication with backend
"""

import logging
from typing import Optional, Dict, Any
from datetime import datetime, timedelta
from .client import BackendClient


logger = logging.getLogger(__name__)


class AuthManager:
    """Manages authentication with backend"""
    
    def __init__(self, client: BackendClient):
        """
        Initialize auth manager
        
        Args:
            client: Backend API client
        """
        self.client = client
        self._token: Optional[str] = None
        self._token_expiry: Optional[datetime] = None
        self._username: Optional[str] = None
        self._current_user: Optional[Dict[str, Any]] = None
        self._user_id: Optional[int] = None
    
    def login(self, username: str, password: str) -> bool:
        """
        Login to backend and obtain JWT token
        
        Args:
            username: Username
            password: Password
            
        Returns:
            True if login successful, False otherwise
        """
        try:
            logger.info(f"Attempting login for user: {username}")
            
            response = self.client.post(
                '/api/v1/auth/login',
                json_data={
                    'username': username,
                    'password': password
                }
            )
            
            # Extract token from response
            token = response.get('token')
            if not token:
                logger.error("No token in login response")
                return False
            
            # Store token and set expiry (24 hours from now)
            self._token = token
            self._token_expiry = datetime.now() + timedelta(hours=24)
            self._username = username
            
            # Set token in client
            self.client.set_token(token)
            
            # Fetch current user details after login
            self.fetch_current_user()
            
            logger.info(f"Login successful for user: {username}")
            return True
            
        except Exception as e:
            logger.error(f"Login failed: {e}")
            return False
    
    def fetch_current_user(self) -> Optional[Dict[str, Any]]:
        """
        Fetch logged-in user details from backend.
        Tries multiple methods: /auth/user/{username}, JWT decoding, or login response.
        
        Returns:
            User data dictionary with 'id' field, or None if failed
        """
        try:
            # Method 1: Try to get user by username endpoint
            if self._username:
                try:
                    response = self.client.get(f'/api/v1/auth/user/{self._username}')
                    if response and 'id' in response:
                        self._current_user = response
                        self._user_id = response.get('id')
                        logger.info(f"✅ Fetched current user: user_id={self._user_id}, username={self._username}")
                        return response
                except Exception as e:
                    logger.debug(f"Could not fetch user by username: {e}")
            
            # Method 2: Try to decode JWT token to extract user_id
            if self._token:
                try:
                    user_id = self._decode_user_id_from_token(self._token)
                    if user_id:
                        self._user_id = user_id
                        self._current_user = {'id': user_id, 'username': self._username}
                        logger.info(f"✅ Extracted user_id from JWT: {user_id}")
                        return self._current_user
                except Exception as e:
                    logger.debug(f"Could not decode JWT: {e}")
            
            logger.warning("⚠️ Could not determine current user_id")
            return None
            
        except Exception as e:
            logger.error(f"Failed to fetch current user: {e}")
            return None
    
    def _decode_user_id_from_token(self, token: str) -> Optional[int]:
        """
        Decode JWT token to extract user_id.
        JWT format: header.payload.signature
        Payload contains user info.
        
        Args:
            token: JWT token string
            
        Returns:
            User ID if found, None otherwise
        """
        try:
            import base64
            import json
            
            # Split token into parts
            parts = token.split('.')
            if len(parts) < 2:
                return None
            
            # Decode payload (second part)
            payload = parts[1]
            # Add padding if needed
            padding = 4 - len(payload) % 4
            if padding != 4:
                payload += '=' * padding
            
            decoded = base64.urlsafe_b64decode(payload)
            payload_data = json.loads(decoded)
            
            # Try common JWT claims for user ID
            user_id = payload_data.get('userId') or payload_data.get('user_id') or payload_data.get('id') or payload_data.get('sub')
            
            if user_id:
                return int(user_id) if isinstance(user_id, (int, str)) else None
                
        except Exception as e:
            logger.debug(f"JWT decode error: {e}")
        
        return None
    
    def get_current_user_id(self) -> Optional[int]:
        """
        Get current authenticated user's ID
        
        Returns:
            User ID or None if not available
        """
        if self._user_id:
            return self._user_id
        
        # Try to fetch if not already fetched
        if self.is_authenticated() and not self._current_user:
            self.fetch_current_user()
        
        return self._user_id
    
    def logout(self) -> None:
        """Logout and clear token"""
        self._token = None
        self._token_expiry = None
        self._username = None
        self._current_user = None
        self._user_id = None
        self.client.clear_token()
        logger.info("Logged out successfully")
    
    def is_authenticated(self) -> bool:
        """
        Check if currently authenticated
        
        Returns:
            True if authenticated and token is valid
        """
        if not self._token or not self._token_expiry:
            return False
        
        # Check if token is expired
        if datetime.now() >= self._token_expiry:
            logger.warning("Token expired")
            self.logout()
            return False
        
        return True
    
    def get_token(self) -> Optional[str]:
        """
        Get current JWT token
        
        Returns:
            JWT token or None if not authenticated
        """
        if self.is_authenticated():
            return self._token
        return None
    
    def get_username(self) -> Optional[str]:
        """
        Get current username
        
        Returns:
            Username or None if not authenticated
        """
        return self._username if self.is_authenticated() else None
    
    def ensure_authenticated(self, username: str, password: str) -> bool:
        """
        Ensure user is authenticated (login if not)
        
        Args:
            username: Username
            password: Password
            
        Returns:
            True if authenticated, False otherwise
        """
        if self.is_authenticated():
            return True
        
        return self.login(username, password)

