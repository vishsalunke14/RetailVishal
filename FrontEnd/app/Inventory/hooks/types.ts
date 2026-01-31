// Shared types for Inventory module

export type Item = {
  id?: number;
  name: string;
  code?: string;
  category?: any;
  hsnSacCode?: string;
  expiryDate: string;
  purchasePrice: number;
  salePrice: number;
  salePriceMode: 'WITH_TAX' | 'WITHOUT_TAX';
  primaryUnit: string;
  quantity: number;
  taxRate?: number;
  taxType?: string;
  discountAmount?: number;
  discountPercentage?: number;
  discountType?: 'AMOUNT' | 'PERCENTAGE';
  secondaryUnit?: string;
  salePriceWithoutTax?: number;
  salePriceWithTax?: number;
  finalPrice?: number;
  createdDate?: string;
  lastUpdated?: string;
  currentStock?: number;
};

export type StockTransaction = {
  id: string;
  type: 'Opening stock' | 'Purchase' | 'Sales' | 'Stock Adjustment';
  date: string;
  reference: string;
  quantity: number;
  amount: number;
  balance: number;
};

export interface WebSocketMessage {
  type: 'speak' | 'acknowledge' | 'error';
  text?: string;
  recognized?: string;
  step?: string;
  status?: string;
  error_message?: string;
  item_data?: {
    name?: string;
    price?: number;
    quantity?: number;
    category?: string;
    hsn_code?: string;
    unit?: string;
    purchase_price?: number;
    [key: string]: any;
  };
}

export interface CollectedItemData {
  name?: string;
  price?: number;
  quantity?: number;
  category?: string;
  hsnCode?: string;
  unit?: string;
  purchasePrice?: number;
  [key: string]: any;
}

export interface ItemPageProps {
  items?: Item[];
  onItemPress?: (item: Item) => void;
}

export interface ItemCardProps {
  item: Item;
  onPress: (item: Item) => void;
}

