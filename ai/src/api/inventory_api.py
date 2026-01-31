"""
Inventory API
Handles inventory-related operations with backend
"""

import logging
from typing import List, Dict, Any, Optional
from .client import BackendClient


logger = logging.getLogger(__name__)


class InventoryAPI:
    """API client for inventory operations"""
    
    def __init__(self, client: BackendClient):
        """
        Initialize inventory API
        
        Args:
            client: Backend API client
        """
        self.client = client
        self.base_endpoint = '/api/v1/inventory'
    
    def create_item_with_inventory(
        self, 
        item_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Create item with inventory record (recommended for voice interface)
        
        Args:
            item_data: Item and inventory data
                - itemName (str): Item name
                - purchasePrice (float): Purchase price
                - salePrice (float): Sale price
                - quantity (int): Item quantity (default 1)
                - openingStock (int): Initial stock
                - currentStock (int): Current stock (same as opening)
                - userId (int): User ID
                - minStockQuantity (int, optional): Minimum stock alert
                - primaryUnit (str, optional): Unit (e.g., "KG", "PCS")
                
        Returns:
            Created inventory data (includes item info)
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Creating item with inventory: {item_data.get('itemName')}")
        
        try:
            # Ensure required fields
            if 'quantity' not in item_data:
                item_data['quantity'] = 1  # Item quantity (always 1)
            
            if 'currentStock' not in item_data and 'openingStock' in item_data:
                item_data['currentStock'] = item_data['openingStock']
            
            response = self.client.post(
                self.base_endpoint,  # POST /api/v1/inventory
                json_data=item_data
            )
            logger.info(f"Item and inventory created successfully")
            return response
        except Exception as e:
            logger.error(f"Failed to create item with inventory: {e}")
            raise
    
    def get_inventory(self) -> List[Dict[str, Any]]:
        """
        Get all inventory items
        
        Returns:
            List of inventory items with stock information
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info("Fetching inventory")
        
        try:
            response = self.client.get(self.base_endpoint)
            return response if isinstance(response, list) else []
        except Exception as e:
            logger.error(f"Failed to fetch inventory: {e}")
            raise
    
    def get_inventory_by_item(self, item_id: int) -> Optional[Dict[str, Any]]:
        """
        Get inventory for specific item
        
        Args:
            item_id: Item ID
            
        Returns:
            Inventory data or None if not found
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Fetching inventory for item: {item_id}")
        
        try:
            response = self.client.get(f"{self.base_endpoint}/item/{item_id}")
            return response
        except Exception as e:
            logger.error(f"Failed to fetch inventory for item: {e}")
            return None
    
    def get_low_stock_items(self, threshold: int = 10) -> List[Dict[str, Any]]:
        """
        Get items with low stock
        
        Args:
            threshold: Stock threshold
            
        Returns:
            List of low stock items
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Fetching low stock items (threshold: {threshold})")
        
        try:
            response = self.client.get(
                f"{self.base_endpoint}/low-stock",
                params={'threshold': threshold}
            )
            return response if isinstance(response, list) else []
        except Exception as e:
            logger.error(f"Failed to fetch low stock items: {e}")
            raise
    
    def update_stock(
        self, 
        item_id: int, 
        quantity: int,
        operation: str = 'SET'
    ) -> Dict[str, Any]:
        """
        Update stock quantity
        
        Args:
            item_id: Item ID
            quantity: Quantity to set/add/subtract
            operation: Operation type ('SET', 'ADD', 'SUBTRACT')
            
        Returns:
            Updated inventory data
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Updating stock for item {item_id}: {operation} {quantity}")
        
        try:
            response = self.client.put(
                f"{self.base_endpoint}/update-stock",
                json_data={
                    'itemId': item_id,
                    'quantity': quantity,
                    'operation': operation
                }
            )
            logger.info(f"Stock updated successfully for item: {item_id}")
            return response
        except Exception as e:
            logger.error(f"Failed to update stock: {e}")
            raise
    
    def check_stock_availability(
        self, 
        item_id: int, 
        required_quantity: int
    ) -> bool:
        """
        Check if sufficient stock is available
        
        Args:
            item_id: Item ID
            required_quantity: Required quantity
            
        Returns:
            True if sufficient stock available, False otherwise
        """
        logger.info(f"Checking stock for item {item_id}: need {required_quantity}")
        
        try:
            inventory = self.get_inventory_by_item(item_id)
            
            if not inventory:
                logger.warning(f"No inventory found for item: {item_id}")
                return False
            
            current_stock = inventory.get('currentStock', 0)
            available = current_stock >= required_quantity
            
            logger.info(
                f"Stock check: current={current_stock}, "
                f"required={required_quantity}, available={available}"
            )
            
            return available
            
        except Exception as e:
            logger.error(f"Failed to check stock availability: {e}")
            return False
    
    def get_stock_value(self) -> Dict[str, Any]:
        """
        Get total inventory value
        
        Returns:
            Inventory value summary
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info("Fetching inventory value")
        
        try:
            response = self.client.get(f"{self.base_endpoint}/value")
            return response
        except Exception as e:
            logger.error(f"Failed to fetch inventory value: {e}")
            raise

