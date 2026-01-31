"""
Item API
Handles item-related operations with backend
"""

import logging
from typing import List, Dict, Any, Optional
from .client import BackendClient


logger = logging.getLogger(__name__)


class ItemAPI:
    """API client for item operations"""
    
    def __init__(self, client: BackendClient):
        """
        Initialize item API
        
        Args:
            client: Backend API client
        """
        self.client = client
        self.base_endpoint = '/api/v1/items'
    
    def create_item(self, item_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a new item
        
        Args:
            item_data: Item data
                - name (str): Item name
                - purchasePrice (float): Purchase price
                - salePrice (float): Sale price
                - quantity (int): Item quantity (will be set to 1, stock goes to inventory)
                - code (str, optional): Item code
                - hsnSacCode (str, optional): HSN/SAC code
                - taxRate (float, optional): Tax rate
                - primaryUnit (str, optional): Unit (e.g., "KG", "PCS")
                
        Returns:
            Created item data
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Creating item: {item_data.get('name')}")
        
        try:
            # Ensure quantity is set to 1 for item (stock is managed in inventory)
            if 'quantity' not in item_data:
                item_data['quantity'] = 1
            
            response = self.client.post(
                self.base_endpoint,
                json_data=item_data
            )
            logger.info(f"Item created successfully: {response.get('id')}")
            return response
        except Exception as e:
            logger.error(f"Failed to create item: {e}")
            raise
    
    def get_item(self, item_id: int) -> Dict[str, Any]:
        """
        Get item by ID
        
        Args:
            item_id: Item ID
            
        Returns:
            Item data
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Fetching item: {item_id}")
        
        try:
            response = self.client.get(f"{self.base_endpoint}/{item_id}")
            return response
        except Exception as e:
            logger.error(f"Failed to fetch item: {e}")
            raise
    
    def get_all_items(self) -> List[Dict[str, Any]]:
        """
        Get all items
        
        Returns:
            List of items
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info("Fetching all items")
        
        try:
            response = self.client.get(self.base_endpoint)
            return response if isinstance(response, list) else []
        except Exception as e:
            logger.error(f"Failed to fetch items: {e}")
            raise
    
    def search_items(self, query: str) -> List[Dict[str, Any]]:
        """
        Search items by name (fuzzy search)
        
        Args:
            query: Search query
            
        Returns:
            List of matching items
        """
        logger.info(f"Searching items: {query}")
        
        try:
            # Get all items and filter locally (backend doesn't have search endpoint yet)
            all_items = self.get_all_items()
            
            # Fuzzy match
            query_lower = query.lower().strip()
            matching_items = []
            
            for item in all_items:
                name = item.get('name', '').lower()
                
                # Check if query matches name
                if (query_lower in name or 
                    name in query_lower or 
                    name.startswith(query_lower)):
                    matching_items.append(item)
            
            logger.info(f"Found {len(matching_items)} matching items")
            return matching_items
            
        except Exception as e:
            logger.error(f"Failed to search items: {e}")
            raise
    
    def update_item(self, item_id: int, item_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Update an existing item
        
        Args:
            item_id: Item ID
            item_data: Updated item data
            
        Returns:
            Updated item data
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Updating item: {item_id}")
        
        try:
            response = self.client.put(
                f"{self.base_endpoint}/{item_id}",
                json_data=item_data
            )
            logger.info(f"Item updated successfully: {item_id}")
            return response
        except Exception as e:
            logger.error(f"Failed to update item: {e}")
            raise
    
    def delete_item(self, item_id: int) -> bool:
        """
        Delete an item
        
        Args:
            item_id: Item ID
            
        Returns:
            True if deleted successfully
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Deleting item: {item_id}")
        
        try:
            self.client.delete(f"{self.base_endpoint}/{item_id}")
            logger.info(f"Item deleted successfully: {item_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to delete item: {e}")
            raise
    
    def get_item_by_name(self, name: str) -> Optional[Dict[str, Any]]:
        """
        Get item by exact name match
        
        Args:
            name: Item name
            
        Returns:
            Item data or None if not found
        """
        logger.info(f"Finding item by name: {name}")
        
        try:
            all_items = self.get_all_items()
            name_lower = name.lower().strip()
            
            for item in all_items:
                if item.get('name', '').lower().strip() == name_lower:
                    return item
            
            logger.warning(f"Item not found: {name}")
            return None
            
        except Exception as e:
            logger.error(f"Failed to find item: {e}")
            raise

