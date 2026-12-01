# 🛒 Smart Kirana Store - Billing & Inventory Management System

A complete, modern, responsive **Smart Kirana Store Billing & Inventory Management Website** built with **Python Flask**, **React.js**, **Tailwind CSS**, and **MySQL** (with automatic embedded SQLite fallback for zero-friction testing).

Inspired by modern supermarket and Indian Kirana POS systems, featuring **real-time webcam barcode scanning**, **instant inventory deduction**, **demo UPI QR payment simulations**, and **professional PDF/thermal receipts**.

---

## 🌟 Key Features

### 1. 📊 Admin Dashboard
- **Today's Sales & Bills Count**: Live calculations directly from the database.
- **Total Revenue & Gross Margin**: Automated profit tracking based on wholesale purchase cost vs selling price.
- **Low Stock Urgency Widget**: Real-time alerts for products whose stock drops below their reorder threshold.
- **Interactive Sales Charts**: 7-day revenue trend line chart and 6-month performance powered by Chart.js.
- **Recent Transactions Table**: View recent counter receipts with customer info and quick receipt viewer.

### 2. 📷 Barcode Scanner (Webcam, Scanner Gun & Manual)
- **Webcam / Camera Scanner**: Real-time camera barcode reader powered by `Html5Qrcode` supporting **EAN-13, EAN-8, CODE-128, UPC-A, and QR Codes**.
- **Audio Feedback**: Synthesized Web Audio POS chime/beep on barcode detection.
- **Hardware Wedge Compatibility**: Full keyboard wedge support for USB and Bluetooth handheld barcode guns.
- **Auto Database Query**: Instant lookup of product name, image, stock, and price.
- **Quick Add Prompt**: If an unregistered barcode is scanned, a prompt allows 1-click addition into the catalogue.

### 3. 🛍️ Point-of-Sale (POS) Billing Terminal
- **Split-Screen Design**: Catalog search and category pills on the left; live billing cart on the right.
- **Rapid Cart Adjustments**: Quantity increment/decrement with stock cap protection, item removal, and subtotal calculation.
- **Discounts & Tax Calculation**: Percentage (%) or flat (₹) discounts; GST tax calculation (0%, 5%, 12%, 18%, 28%).
- **Customer Selection & Quick Add**: Attach registered customer or bill as "Walk-in Customer".
- **Unique Invoice Numbering**: Automated format `INV-YYYYMMDD-XXXX`.

### 4. 💳 Demo Payment Simulator
- **Safe Testing Mode**: Clear visual indicator that no actual banking or real money transactions occur.
- **Cash Mode**: Calculates change to return automatically with quick cash denomination presets (₹100, ₹500, ₹2000).
- **UPI QR Code Simulation**: Dynamically generates dummy UPI QR codes with store VPA (`smartkirana@upi`), bill total, and customer info. Includes a "Simulate Scan & Pay" button.
- **Card / POS Mode**: Simulation of chip/swipe and NFC contactless card terminals.
- **Celebration Feedback**: Confetti explosion (`canvas-confetti`) and payment confirmation sound upon completion.

### 5. 🧾 Invoices & Thermal Receipts
- **Dual Printing Formats**:
  - **Thermal Roll Receipt (80mm)**: Standard supermarket thermal layout.
  - **Standard A4 Invoice**: Complete with store GSTIN, itemized HSN/barcodes, tax breakdown, and footer.
- **PDF Download**: Client-side instant vector PDF export powered by `jsPDF`.
- **WhatsApp Share Link**: 1-click WhatsApp message generation with invoice summary.

### 6. 📦 Inventory & Stock Audit Trail
- **Automatic Stock Deduction**: Product stock decreases automatically in the database upon invoice creation.
- **Stock Movement Log**: Audit trail recording reason (`sale`, `restock`, `adjustment`, `damage`), user, timestamp, and invoice reference.
- **Restock & Adjust Modal**: Easily record incoming distributor deliveries or write off damaged items.

### 7. 👥 Customer Management (Khata & CRM)
- Maintain customer name, phone number, address, and purchase records.
- Track lifetime purchases and total counter visits.
- View full customer purchase history and reprint past invoices.

### 8. 📈 Reports & Business Intelligence
- Filter sales performance by: **Today, Yesterday, Last 7 Days, Last 30 Days, or Custom Range**.
- Breakdown of payment methods (Cash vs UPI vs Card).
- **Top 10 Moving Groceries**: Track best-selling items by volume and revenue.
- **Export to CSV**: Download sales summaries and inventory spreadsheets with 1 click.

### 9. ⚙️ Store Settings & Diagnostics
- Customize store name, address, phone, GSTIN, UPI ID, default GST %, and receipt footer.
- View live database engine status (MySQL vs SQLite fallback).
- Re-seed demo data button for fresh demonstration testing.
- Change admin/cashier passwords with secure hashing.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | HTML5, CSS3, JavaScript (ES6+), React.js 18, Tailwind CSS 3, Plus Jakarta Sans font |
| **Backend** | Python 3, Flask 3, RESTful APIs, Flask-CORS, Werkzeug (Password Hashing), ItsDangerous (JWT Auth) |
| **Database** | MySQL 8.0 (Primary) + Intelligent zero-config SQLite fallback |
| **Libraries** | `html5-qrcode` (Webcam barcode scan), `Chart.js` (Analytics), `jsPDF` (Invoice PDFs), `canvas-confetti` |

---

## 📂 Folder Structure

```text
smart-kirana-billing/
├── backend/
│   ├── app.py                     # Flask application factory & frontend router
│   ├── config.py                  # Environment & database configuration
│   ├── database.py                # Dual DB connector (MySQL + SQLite fallback)
│   ├── seed.py                    # Initial demo database seeder
│   ├── routes/
│   │   ├── auth_routes.py         # Login, logout, password change
│   │   ├── dashboard_routes.py    # Live KPI stats, charts, recent bills
│   │   ├── product_routes.py      # Product CRUD, barcode query, categories
│   │   ├── billing_routes.py      # POS checkout, invoice generator
│   │   ├── inventory_routes.py    # Stock tracking, adjustments, audit log
│   │   ├── customer_routes.py     # Customers CRUD, purchase history
│   │   ├── report_routes.py       # Sales analytics, CSV exports
│   │   └── settings_routes.py     # Store profile, GSTIN, receipt preferences
│   └── utils/
│       ├── auth_helper.py         # Signed Bearer token generator & @token_required
│       └── helpers.py             # Invoice number generator, formatters
├── database/
│   ├── schema.sql                 # Complete MySQL schema DDL
│   └── seed_data.sql              # Realistic Kirana grocery products & barcodes
├── frontend/
│   ├── index.html                 # Main website HTML with Tailwind & React 18
│   ├── package.json               # Optional Node.js package descriptor
│   └── static/
│       ├── css/
│       │   └── custom.css         # Purple theme styling, animations, thermal print CSS
│       └── js/
│           ├── api.js             # Centralized API service & Web Audio beep synth
│           ├── components/        # Header, Sidebar, BarcodeCamera, PaymentModal, InvoiceModal
│           ├── pages/             # Dashboard, POS, Scanner, Products, Inventory, etc.
│           └── app.js             # React Root & Global State Controller
├── .env.example                   # Environment configuration template
├── requirements.txt               # Python dependencies
├── run.py                         # Startup launcher script
├── test_integration.py            # Comprehensive 10-step integration test suite
└── README.md                      # Complete documentation
```

---

## 🚀 Quick Start Guide (Windows / Mac / Linux)

### Step 1: Open the Project in VS Code
1. Open **Visual Studio Code**.
2. Click **File -> Open Folder...** and select:
   ```text
   C:\Users\vijay\.gemini\antigravity\scratch\smart-kirana-billing
   ```

### Step 2: Install Python Dependencies
Open the VS Code Terminal (`Ctrl + ~` or **Terminal -> New Terminal**) and run:
```bash
pip install -r requirements.txt
```
*(Dependencies: `Flask`, `flask-cors`, `PyMySQL`, `cryptography`, `itsdangerous`, `Werkzeug`, `python-dotenv`)*

### Step 3: Run the Website
Simply run:
```bash
python run.py
```
*(Or `python backend/app.py`)*

You will see:
```text
==================================================================
🛒 SMART KIRANA STORE BILLING & INVENTORY MANAGEMENT SYSTEM
==================================================================
🌐 Open in your browser: http://127.0.0.1:5000
👤 Admin Login:   username: admin     password: admin123
👤 Cashier Login: username: cashier1  password: admin123
📷 Barcode Scanner: Ready (Webcam / USB Scanner / Manual)
💳 Demo Payment: UPI QR & Cash Simulation ready
==================================================================
```

Open your browser at **`http://127.0.0.1:5000`**!

---

## 🗄️ Database Setup Instructions

The application has an **intelligent database layer**:
- If MySQL is running, it connects to MySQL.
- If MySQL is not running or not configured, it **automatically runs on embedded SQLite** with the exact same tables and sample data, so you can test the website immediately without configuring anything!

### To use MySQL (XAMPP / WampServer / MySQL Server):

1. **Start MySQL Server** in XAMPP or your local MySQL service.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`) or MySQL Command Line.
3. Import the database schema:
   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/seed_data.sql
   ```
4. Configure your `.env` file (or edit `backend/config.py`):
   ```env
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=your_password
   MYSQL_DB=smart_kirana
   ```
5. When you launch `python run.py`, the backend will display:
   ```text
   [Database] Active Engine: MySQL (`smart_kirana` on 127.0.0.1:3306)
   ```

---

## 🔑 Default Login Credentials

| Role | Username | Password | Access Privileges |
|---|---|---|---|
| **Store Owner / Admin** | `admin` | `admin123` | Full Access (Dashboard, POS, Products CRUD, Stock Adjustment, Reports, Settings) |
| **Store Cashier** | `cashier1` | `admin123` | POS Counter, Barcode Scanner, Customers, Invoices |

*(You can also click the quick-fill buttons on the login screen to sign in with one click)*

---

## 🏷️ Sample Products & Test Barcodes

You can test manual barcode lookup or scan barcodes using your phone/webcam:

| Barcode | Product Name | Category | Selling Price |
|---|---|---|---|
| `8901030383701` | Tata Salt Vacuum Evaporated 1kg | Daily Essentials & Atta | ₹26.00 |
| `8901058852333` | Maggi 2-Minute Masala Noodles 70g | Snacks & Biscuits | ₹14.00 |
| `8901719101037` | Parle-G Gold Glucose Biscuits 1kg | Snacks & Biscuits | ₹110.00 |
| `8906007280014` | Fortune Sunlite Sunflower Oil 1L | Oils & Masalas | ₹138.00 |
| `8901207010018` | Aashirvaad Shudh Chakki Atta 5kg | Daily Essentials & Atta | ₹245.00 |
| `8901030825270` | Red Label Natural Care Tea 500g | Beverages & Tea | ₹299.00 |
| `8901262010053` | Amul Butter Pasteurised 500g | Dairy & Breakfast | ₹265.00 |
| `8901030010416` | Surf Excel Quick Wash Powder 1kg | Household & Cleaning | ₹195.00 |
| `8901314010512` | Colgate Strong Teeth Dental Cream 200g | Personal Care & Hygiene | ₹108.00 |
| `8901030582012` | Dettol Original Bath Soap (Pack of 4) | Personal Care & Hygiene | ₹210.00 |

*(You can also create custom products and click "Auto-generate EAN" to create new barcodes!)*

---

## ⌨️ POS Keyboard Shortcuts

- **`F2`**: Jump directly to the POS Billing Counter.
- **`F3`**: Open the Webcam Barcode Scanner.
- **`Enter`**: Submit barcode wedge input / add to cart.
- **`Ctrl + P`**: Print current thermal receipt / A4 bill.

---

## 🧪 Verification & Integration Testing

The project includes an end-to-end automated integration test suite `test_integration.py` that verifies:
1. Static files delivery (`custom.css`, `api.js`, `app.js`).
2. Admin authentication and JWT token verification.
3. Database connection and schema verification.
4. Product lookup by barcode.
5. POS checkout and inventory deduction transaction.
6. Inventory history audit log creation.
7. Thermal bill retrieval and sales report calculation.

To run tests:
```bash
python test_integration.py
```

---

## 🌐 Online Deployment Guide

### Option 1: Deploy on Render / Railway
1. Push code to GitHub.
2. In Render / Railway, create a new **Web Service**.
3. Set Build Command: `pip install -r requirements.txt`.
4. Set Start Command: `gunicorn backend.app:create_app() --bind 0.0.0.0:$PORT`.
5. Attach a free MySQL database and set `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB` environment variables.

### Option 2: Deploy on Linux VPS (Ubuntu / AWS EC2 / DigitalOcean)
1. Install Python, MySQL Server and Nginx:
   ```bash
   sudo apt update && sudo apt install -y python3-pip python3-venv mysql-server nginx
   ```
2. Clone repository and create a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt gunicorn
   ```
3. Set up Systemd service for Gunicorn and Nginx reverse proxy to port 5000.

---

## 📄 License
MIT License. Built for Smart Kirana Stores & Supermarkets.
