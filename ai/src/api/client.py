"""
Backend API Client
Base HTTP client for communicating with Spring Boot backend
"""

import requests
from typing import Dict, Any, Optional
import logging


logger = logging.getLogger(__name__)


class BackendClient:
    """HTTP client for backend API communication"""
    
    def __init__(self, base_url: str, timeout: int = 30):
        """
        Initialize backend client
        
        Args:
            base_url: Backend API base URL (e.g., http://localhost:8080)
            timeout: Request timeout in seconds
        """
        self.base_url = base_url.rstrip('/')
        self.timeout = timeout
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        })
        self._token: Optional[str] = None
    
    def set_token(self, token: str) -> None:
        """
        Set JWT authentication token
        
        Args:
            token: JWT token
        """
        self._token = token
        self.session.headers.update({
            'Authorization': f'Bearer {token}'
        })
        logger.info("JWT token set successfully")
    
    def clear_token(self) -> None:
        """Clear authentication token"""
        self._token = None
        if 'Authorization' in self.session.headers:
            del self.session.headers['Authorization']
        logger.info("JWT token cleared")
    
    def get(
        self, 
        endpoint: str, 
        params: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Send GET request
        
        Args:
            endpoint: API endpoint (e.g., /api/v1/items)
            params: Query parameters
            
        Returns:
            Response JSON
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        url = f"{self.base_url}{endpoint}"
        logger.debug(f"GET {url} with params: {params}")
        
        try:
            response = self.session.get(
                url, 
                params=params, 
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"GET request failed: {e}")
            raise
    
    def post(
        self, 
        endpoint: str, 
        data: Optional[Dict[str, Any]] = None,
        json_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Send POST request
        
        Args:
            endpoint: API endpoint
            data: Form data
            json_data: JSON data
            
        Returns:
            Response JSON
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        url = f"{self.base_url}{endpoint}"
        logger.debug(f"POST {url} with data: {json_data or data}")
        
        try:
            response = self.session.post(
                url,
                data=data,
                json=json_data,
                timeout=self.timeout
            )
            response.raise_for_status()
            
            # Handle empty responses
            if not response.content:
                return {}
            
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"POST request failed: {e}")
            raise
    
    def put(
        self, 
        endpoint: str, 
        data: Optional[Dict[str, Any]] = None,
        json_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Send PUT request
        
        Args:
            endpoint: API endpoint
            data: Form data
            json_data: JSON data
            
        Returns:
            Response JSON
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        url = f"{self.base_url}{endpoint}"
        logger.debug(f"PUT {url} with data: {json_data or data}")
        
        try:
            response = self.session.put(
                url,
                data=data,
                json=json_data,
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"PUT request failed: {e}")
            raise
    
    def delete(self, endpoint: str) -> Dict[str, Any]:
        """
        Send DELETE request
        
        Args:
            endpoint: API endpoint
            
        Returns:
            Response JSON
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        url = f"{self.base_url}{endpoint}"
        logger.debug(f"DELETE {url}")
        
        try:
            response = self.session.delete(url, timeout=self.timeout)
            response.raise_for_status()
            
            # Handle empty responses
            if not response.content:
                return {}
            
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"DELETE request failed: {e}")
            raise
    
    def health_check(self) -> bool:
        """
        Check if backend is reachable
        
        Returns:
            True if backend is healthy, False otherwise
        """
        try:
            response = self.session.get(
                f"{self.base_url}/actuator/health",
                timeout=5
            )
            return response.status_code == 200
        except Exception:
            return False
    
    def close(self) -> None:
        """Close the session"""
        self.session.close()
        logger.info("Backend client session closed")

