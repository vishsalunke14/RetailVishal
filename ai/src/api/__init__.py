"""API integration layer for backend communication"""
from .client import BackendClient
from .auth import AuthManager
from .invoice_api import InvoiceAPI
from .item_api import ItemAPI
from .inventory_api import InventoryAPI

__all__ = [
    'BackendClient',
    'AuthManager',
    'InvoiceAPI',
    'ItemAPI',
    'InventoryAPI'
]

