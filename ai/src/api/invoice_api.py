"""
Invoice API
Handles invoice-related operations with backend
"""

import logging
from typing import List, Dict, Any, Optional
from datetime import datetime
from .client import BackendClient


logger = logging.getLogger(__name__)


class InvoiceAPI:
    """API client for invoice operations"""
    
    def __init__(self, client: BackendClient):
        """
        Initialize invoice API
        
        Args:
            client: Backend API client
        """
        self.client = client
        self.base_endpoint = '/api/v1/invoices'
    
    def create_invoice(self, invoice_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a new invoice
        
        Args:
            invoice_data: Invoice data
                - customerId (int, optional): Customer ID
                - items (list): List of invoice items
                    - itemId (int): Item ID
                    - quantity (float): Quantity
                    - price (float, optional): Override price
                - date (str, optional): Invoice date (ISO format)
                - status (str, optional): Invoice status
                
        Returns:
            Created invoice data with invoice number
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info("Creating invoice")
        
        try:
            response = self.client.post(
                self.base_endpoint,
                json_data=invoice_data
            )
            logger.info(f"Invoice created: {response.get('invoiceNumber')}")
            return response
        except Exception as e:
            logger.error(f"Failed to create invoice: {e}")
            raise
    
    def create_quick_invoice(
        self, 
        items: List[Dict[str, Any]],
        customer_phone: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Create invoice with minimal data (for voice interface)
        
        Args:
            items: List of items
                - itemId (int): Item ID
                - quantity (float): Quantity
            customer_phone: Optional customer phone number
            
        Returns:
            Created invoice data
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Creating quick invoice with {len(items)} items")
        
        invoice_data = {
            'items': items,
            'date': datetime.now().isoformat()
        }
        
        # Add customer if phone provided
        if customer_phone:
            invoice_data['customerPhone'] = customer_phone
        
        return self.create_invoice(invoice_data)
    
    def get_invoice(self, invoice_id: int) -> Dict[str, Any]:
        """
        Get invoice by ID
        
        Args:
            invoice_id: Invoice ID
            
        Returns:
            Invoice data
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Fetching invoice: {invoice_id}")
        
        try:
            response = self.client.get(f"{self.base_endpoint}/{invoice_id}")
            return response
        except Exception as e:
            logger.error(f"Failed to fetch invoice: {e}")
            raise
    
    def get_invoice_by_number(self, invoice_number: str) -> Optional[Dict[str, Any]]:
        """
        Get invoice by invoice number
        
        Args:
            invoice_number: Invoice number
            
        Returns:
            Invoice data or None if not found
        """
        logger.info(f"Fetching invoice by number: {invoice_number}")
        
        try:
            # Get all invoices and filter (backend doesn't have search by number endpoint)
            invoices = self.list_invoices(page=0, size=100)
            
            for invoice in invoices.get('content', []):
                if invoice.get('invoiceNumber') == invoice_number:
                    return invoice
            
            logger.warning(f"Invoice not found: {invoice_number}")
            return None
            
        except Exception as e:
            logger.error(f"Failed to fetch invoice by number: {e}")
            return None
    
    def list_invoices(
        self, 
        customer_id: Optional[int] = None,
        page: int = 0,
        size: int = 20
    ) -> Dict[str, Any]:
        """
        List invoices with pagination
        
        Args:
            customer_id: Filter by customer ID
            page: Page number (0-indexed)
            size: Page size
            
        Returns:
            Paginated invoice list
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Listing invoices (page: {page}, size: {size})")
        
        try:
            params = {
                'page': page,
                'size': size
            }
            
            if customer_id:
                params['customerId'] = customer_id
            
            response = self.client.get(self.base_endpoint, params=params)
            return response
        except Exception as e:
            logger.error(f"Failed to list invoices: {e}")
            raise
    
    def update_invoice(
        self, 
        invoice_id: int, 
        invoice_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Update an existing invoice
        
        Args:
            invoice_id: Invoice ID
            invoice_data: Updated invoice data
            
        Returns:
            Updated invoice data
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Updating invoice: {invoice_id}")
        
        try:
            response = self.client.put(
                f"{self.base_endpoint}/{invoice_id}",
                json_data=invoice_data
            )
            logger.info(f"Invoice updated successfully: {invoice_id}")
            return response
        except Exception as e:
            logger.error(f"Failed to update invoice: {e}")
            raise
    
    def delete_invoice(self, invoice_id: int) -> bool:
        """
        Delete an invoice
        
        Args:
            invoice_id: Invoice ID
            
        Returns:
            True if deleted successfully
            
        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Deleting invoice: {invoice_id}")
        
        try:
            self.client.delete(f"{self.base_endpoint}/{invoice_id}")
            logger.info(f"Invoice deleted successfully: {invoice_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to delete invoice: {e}")
            raise
    
    def get_today_sales(self) -> Dict[str, Any]:
        """
        Get today's sales summary
        
        Returns:
            Sales summary
        """
        logger.info("Fetching today's sales")
        
        try:
            # Get recent invoices and calculate
            invoices = self.list_invoices(page=0, size=100)
            
            today = datetime.now().date()
            total_sales = 0.0
            invoice_count = 0
            
            for invoice in invoices.get('content', []):
                invoice_date_str = invoice.get('date')
                if invoice_date_str:
                    invoice_date = datetime.fromisoformat(invoice_date_str).date()
                    if invoice_date == today:
                        total_sales += invoice.get('grandTotal', 0)
                        invoice_count += 1
            
            return {
                'date': today.isoformat(),
                'totalSales': total_sales,
                'invoiceCount': invoice_count
            }
            
        except Exception as e:
            logger.error(f"Failed to fetch today's sales: {e}")
            raise

