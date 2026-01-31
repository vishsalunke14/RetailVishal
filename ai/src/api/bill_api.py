"""
Bill API
Handles bill-related operations with backend
"""

import logging
from typing import List, Dict, Any, Optional
from datetime import datetime
from .client import BackendClient


logger = logging.getLogger(__name__)


class BillAPI:
    """API client for bill operations"""

    def __init__(self, client: BackendClient):
        """
        Initialize bill API

        Args:
            client: Backend API client
        """
        self.client = client
        self.base_endpoint = '/api/v1/sale-invoices'

    def create_bill(self, bill_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a new bill

        Args:
            bill_data: Bill data
                - customerId (int, optional): Customer ID
                - items (list): List of bill items
                    - itemId (int): Item ID
                    - quantity (float): Quantity
                    - price (float, optional): Override price
                - date (str, optional): Bill date (ISO format)
                - status (str, optional): Bill status

        Returns:
            Created bill data with bill number

        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info("Creating bill")

        try:
            response = self.client.post(
                self.base_endpoint,
                json_data=bill_data
            )
            logger.info(f"Bill created: {response.get('invoiceNumber')}")
            return response
        except Exception as e:
            logger.error(f"Failed to create bill: {e}")
            raise

    def create_quick_bill(
        self,
        items: List[Dict[str, Any]],
        customer_phone: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Create bill with minimal data (for voice interface)

        Args:
            items: List of items
                - itemId (int): Item ID
                - quantity (float): Quantity
            customer_phone: Optional customer phone number

        Returns:
            Created bill data

        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Creating quick bill with {len(items)} items")

        bill_data = {
            'items': items,
            'date': datetime.now().isoformat()
        }

        # Add customer if phone provided
        if customer_phone:
            bill_data['customerPhone'] = customer_phone

        return self.create_bill(bill_data)

    def get_bill(self, bill_id: int) -> Dict[str, Any]:
        """
        Get bill by ID

        Args:
            bill_id: Bill ID

        Returns:
            Bill data

        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Fetching bill: {bill_id}")

        try:
            response = self.client.get(f"{self.base_endpoint}/{bill_id}")
            return response
        except Exception as e:
            logger.error(f"Failed to fetch bill: {e}")
            raise

    def get_bill_by_number(self, bill_number: str) -> Optional[Dict[str, Any]]:
        """
        Get bill by bill number

        Args:
            bill_number: Bill number

        Returns:
            Bill data or None if not found
        """
        logger.info(f"Fetching bill by number: {bill_number}")

        try:
            # Get all bills and filter (backend doesn't have search by number endpoint)
            bills = self.list_bills(page=0, size=100)

            for bill in bills.get('content', []):
                if bill.get('invoiceNumber') == bill_number:
                    return bill

            logger.warning(f"Bill not found: {bill_number}")
            return None

        except Exception as e:
            logger.error(f"Failed to fetch bill by number: {e}")
            return None

    def list_bills(
        self,
        customer_id: Optional[int] = None,
        page: int = 0,
        size: int = 20
    ) -> Dict[str, Any]:
        """
        List bills with pagination

        Args:
            customer_id: Filter by customer ID
            page: Page number (0-indexed)
            size: Page size

        Returns:
            Paginated bill list

        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Listing bills (page: {page}, size: {size})")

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
            logger.error(f"Failed to list bills: {e}")
            raise

    def update_bill(
        self,
        bill_id: int,
        bill_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Update an existing bill

        Args:
            bill_id: Bill ID
            bill_data: Updated bill data

        Returns:
            Updated bill data

        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Updating bill: {bill_id}")

        try:
            response = self.client.put(
                f"{self.base_endpoint}/{bill_id}",
                json_data=bill_data
            )
            logger.info(f"Bill updated successfully: {bill_id}")
            return response
        except Exception as e:
            logger.error(f"Failed to update bill: {e}")
            raise

    def delete_bill(self, bill_id: int) -> bool:
        """
        Delete a bill

        Args:
            bill_id: Bill ID

        Returns:
            True if deleted successfully

        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Deleting bill: {bill_id}")

        try:
            self.client.delete(f"{self.base_endpoint}/{bill_id}")
            logger.info(f"Bill deleted successfully: {bill_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to delete bill: {e}")
            raise

    def get_today_sales(self) -> Dict[str, Any]:
        """
        Get today's sales summary

        Returns:
            Sales summary
        """
        logger.info("Fetching today's sales")

        try:
            # Get recent bills and calculate
            bills = self.list_bills(page=0, size=100)

            today = datetime.now().date()
            total_sales = 0.0
            bill_count = 0

            for bill in bills.get('content', []):
                bill_date_str = bill.get('date')
                if bill_date_str:
                    bill_date = datetime.fromisoformat(bill_date_str).date()
                    if bill_date == today:
                        total_sales += bill.get('grandTotal', 0)
                        bill_count += 1

            return {
                'date': today.isoformat(),
                'totalSales': total_sales,
                'billCount': bill_count
            }

        except Exception as e:
            logger.error(f"Failed to fetch today's sales: {e}")
            raise

    def get_bills_by_status(self, status: str) -> List[Dict[str, Any]]:
        """
        Get bills by status

        Args:
            status: Bill status (e.g., 'PENDING', 'PAID')

        Returns:
            List of bills with the specified status

        Raises:
            requests.exceptions.RequestException: On request failure
        """
        logger.info(f"Fetching bills by status: {status}")

        try:
            response = self.client.get(
                f"{self.base_endpoint}/status/{status}"
            )
            return response if isinstance(response, list) else []
        except Exception as e:
            logger.error(f"Failed to fetch bills by status: {e}")
            raise
