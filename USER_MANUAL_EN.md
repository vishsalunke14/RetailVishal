# Retail Billing App - Comprehensive User Manual

Welcome to the **Retail Billing App**, your complete solution for managing sales, purchases, inventory, and business reports. This guide provides detailed instructions for every feature of the application.

## Table of Contents
1. [Getting Started](#1-getting-started)
2. [Dashboard Overview](#2-dashboard-overview)
3. [Sales Management](#3-sales-management)
    - [Sale Invoice](#31-sale-invoice)
    - [Estimate / Quotation](#32-estimate--quotation)
    - [Sale Order](#33-sale-order)
    - [Delivery Challan](#34-delivery-challan)
    - [Sale Return](#35-sale-return-credit-note)
    - [Payment In](#36-payment-in)
4. [Purchase Management](#4-purchase-management)
    - [Purchase Bill](#41-purchase-bill)
    - [Payment Out](#44-payment-out)
5. [Inventory Management](#5-inventory-management)
    - [Adding a New Item](#51-adding-a-new-item)
6. [Party Management](#6-party-management)
7. [Expenses](#7-expenses)
8. [Reports & Analysis](#8-reports--analysis)
9. [Settings & Support](#9-settings--support)

---

## 1. Getting Started

### Registration & Login
- **Sign Up**: New users must register by providing:
    - **Business Name**: Your company name as it should appear on invoices.
    - **Mobile Number**: Serves as your primary login ID.
    - **Password**: Secure your account.
- **Login**: Access the app using your registered mobile number and password.

---

## 2. Dashboard Overview
The **Homepage** is your command center, offering:
- **Quick Links**: Immediate access to `Sale Invoice`, `Purchase`, `Add Item`, and `Reports`.
- **Business Dashboard**:
    - **Total Sales**: Aggregate value of sales for the selected period.
    - **Cash in Hand**: Current cash balance calculated from cash sales and expenses.
    - **Bank Balance**: Balance from online/cheque transactions.
- **Recent Transactions List**: A chronological history of all recent activities (Sales, Purchases, Returns). Tap any transaction to view details or edit/delete it.

---

## 3. Sales Management
Manage all customer-facing transactions here.

### 3.1 Sale Invoice
Create professional GST/Non-GST bills for your customers.
**Steps:**
1.  Navigate to **Sale > Sale Invoice**.
2.  **Payment Mode**: Choose **Credit** (for later payment) or **Cash** (for immediate payment).
3.  **Customer Details**:
    -   *If Credit*: Customer Name `(Required)` and Phone Number `(Required)` are mandatory for ledger tracking.
    -   *If Cash*: Optional, but recommended for records.
4.  **Invoice Details**:
    -   **Invoice No**: Auto-generated (e.g., INV-1, INV-2). You can manually override this if needed.
    -   **Date**: Defaults to today. Click to backdate if necessary.
5.  **Add Items**:
    -   Tap **Add Items**. Search for an existing product or add a new one on the fly.
    -   **Qty**: Enter quantity.
    -   **Rate**: Sale price per unit.
    -   **Discount**: Enter in ₹ or % per item.
    -   **Tax**: Select applicable GST rate (0%, 5%, 12%, 18%, 28%).
6.  **State of Supply**: Select the state where goods are delivered (important for IGST vs CGST/SGST).
7.  **Description**: Add notes (e.g., "Warranty valid for 1 year").
8.  **Action**:
    -   **Save & New**: Save current bill and open a fresh form.
    -   **Generate Invoice**: Finalizes the bill and shows Print/Share options.
    -   **Share PDF**: Share invoice directly via WhatsApp/Email.

### 3.2 Estimate / Quotation
Send a price proposal to a client.
-   Follows the same flow as a Sale Invoice.
-   **Note**: Estimates do **not** deduct stock from inventory. They can be converted to a Sale Invoice later.

### 3.3 Sale Order
Record a confirmed order to be fulfilled later.
-   Enter **Delivery Date** to track when the order is due.
-   Helps in planning inventory requirements.

### 3.4 Delivery Challan
Use this document when moving goods without an immediate invoice (e.g., sending goods for approval, exhibition, or job work).
-   Tracks stock movement without financial implication until converted to a Sale Invoice.

### 3.5 Sale Return (Credit Note)
Process returns from customers.
1.  Navigate to **Sale > Sale Return**.
2.  Select **Customer** or search by **Original Invoice Number**.
3.  Add the items being returned.
4.  **Effects**:
    -   Increases your Inventory Stock.
    -   Credits the Customer’s Ledger (reduces their debt).

### 3.6 Payment In
Record money received from customers against pending dues.
1.  Navigate to **Sale > Payment In**.
2.  Select **Customer**. Check their *Current Balance*.
3.  Enter **Amount Received**.
4.  Select **Payment Mode** (Cash, UPI, Cheque, Bank Transfer).
5.  Add **Note** (e.g., "Part payment for bill #123").

---

## 4. Purchase Management
Track procurement and supplier accounts.

### 4.1 Purchase Bill
Record stock sent by suppliers.
1.  Navigate to **Purchase > Purchase**.
2.  **Bill No**: Enter supplier's invoice number.
3.  **Date**: Date of purchase.
4.  **Supplier Details**: Select from list or add new.
    -   *Balance*: Shows how much you owe them.
5.  **Add Items**:
    -   **Rate**: Enter your Purchase Price (Cost Price).
    -   **Tax Mode**: Choose **With Tax** (inclusive) or **Without Tax** (exclusive) to calculate costs correctly.
6.  **Save**: This strictly **increases** your inventory stock count.

### 4.4 Payment Out
Record payments made to suppliers.
1.  Navigate to **Purchase > Payment Out**.
2.  Select **Supplier**.
3.  Enter **Amount Paid**.
4.  Select **Payment Mode**.
5.  This reduces your debt (Accounts Payable) to the supplier.

---

## 5. Inventory Management
This is the heart of your business. Keep it accurate.

### 5.1 Adding a New Item
1.  Go to **Add Item** (or Inventory > +).
2.  **Basic Details**:
    -   **Item Name**: `(Required)` e.g., "Parle-G 100g".
    -   **Category**: Group items (e.g., "Biscuits", "Electronics").
    -   **Unit**: Select Primary Unit (Pcs, Kg, Ltr, Box).
3.  **Pricing**:
    -   **Sale Price**: Selling rate.
    -   **Purchase Price**: Cost rate.
    -   **Tax Rate**: GST % (5, 12, 18, 28).
4.  **Stock Details**:
    -   **Opening Stock**: Quantity you currently have.
    -   **As Of Date**: Date for opening stock.
    -   **Min Stock**: Set a limit to get low-stock alerts.
    -   **Item Location**: Shelf/Rack number (optional).
5.  **Item Code**:
    -   Click **Autogenerate** to get a unique code (e.g., ITEM001).
    -   Or scan/type a barcode manually.
6.  **HSN/SAC**: Important for GST filing. Search by name or code.

---

## 6. Party Management
Your address book for business.
-   **Customers**: People you sell to.
    -   Set **Credit Limit** to restrict sales if they owe too much.
-   **Suppliers**: People you buy from.
-   **Import/Export**: You can import contacts from your phone.

---

## 7. Expenses
Track overhead costs to know your *Net Profit*.
-   **Categories**: Rent, Salary, Travel, Electricity, Tea/Coffee.
-   **Entry**:
    1.  Select Category.
    2.  Enter Amount.
    3.  Select Date.
    4.  Add Note (e.g., "Sales Staff Salary for Jan").

---

## 8. Reports & Analysis
Make data-driven decisions.

-   **Day Book**: Detailed list of every single transaction (Money In/Out) for the day.
-   **Stock Summary**:
    -   Current Value of Stock.
    -   Quantity on Hand.
-   **Profit & Loss**:
    -   `Gross Profit` = Sales - Cost of Goods Sold.
    -   `Net Profit` = Gross Profit - Expenses.
-   **Party Reports**:
    -   **Customer Pending**: List of customers who owe you money.
    -   **Supplier Pending**: List of suppliers you need to pay.
-   **GST Reports**:
    -   **GSTR-1**: Sales details for tax filing.
    -   **GSTR-2**: Purchase details.
    -   **GSTR-3B**: Summary return.

---

## 9. Settings & Support
Customize the app to fit your needs.
-   **Profile**: Upload **Logo** and **Signature** to print on invoices.
-   **Invoice Settings**:
    -   Show/Hide HSN code.
    -   Enable/Disable Transport details.
    -   Customize Terms & Conditions.
-   **Data Backup**: Always keep a backup to prevent data loss.
-   **Support**: Call or WhatsApp our support team via the Help section.

---
*Powered by ThynkTech India*
