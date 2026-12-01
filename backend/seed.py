from werkzeug.security import generate_password_hash
from backend.database import get_db

def seed_sqlite():
    """Seeds rich sample data for SQLite mode."""
    with get_db() as db:
        # Check if already seeded
        db.execute("SELECT COUNT(*) as count FROM users;")
        if db.fetchone()['count'] > 0:
            return

        print("[Seed] Populating initial demo data...")
        
        # 1. Store Settings
        db.execute("""
            INSERT OR REPLACE INTO store_settings (
                id, store_name, tagline, address, phone, email, gstin, upi_id, currency_symbol, tax_enabled, default_tax_rate, low_stock_threshold, receipt_footer
            ) VALUES (
                1, 'Apna Smart Kirana Store', 'Sabse Sasta, Sabse Accha Grocery Mart', 
                'Shop No. 14-16, Sai Arcade, Station Road, Kalyan West, Mumbai - 421301', 
                '+91 98200 12345', 'contact@apnasmartkirana.com', '27AABCS1429B1Z', 
                'apnakirana@upi', '₹', 1, 5.0, 10, 
                'Thank you for shopping with us! No returns on opened items. Visit again!'
            );
        """)

        # 2. Users (admin / admin123, cashier1 / admin123)
        pwd_hash = generate_password_hash('admin123')
        db.execute("""
            INSERT INTO users (id, username, email, password_hash, full_name, role, phone, is_active)
            VALUES (1, 'admin', 'admin@smartkirana.com', %s, 'Ramesh Sharma (Admin)', 'admin', '+91 98200 11111', 1);
        """, (pwd_hash,))
        db.execute("""
            INSERT INTO users (id, username, email, password_hash, full_name, role, phone, is_active)
            VALUES (2, 'cashier1', 'cashier1@smartkirana.com', %s, 'Sunil Kumar', 'cashier', '+91 98200 22222', 1);
        """, (pwd_hash,))

        # 3. Categories
        categories = [
            (1, 'Daily Essentials & Atta', 'wheat', 'Atta, Maida, Besan, Rice, Dal & Grains'),
            (2, 'Oils, Ghee & Masalas', 'flame', 'Cooking oils, Mustard oil, Desi Ghee, Spices'),
            (3, 'Snacks & Biscuits', 'cookie', 'Biscuits, Namkeen, Chips, Chocolates, Cookies'),
            (4, 'Beverages & Tea', 'coffee', 'Tea, Coffee, Health Drinks, Soft Drinks, Juices'),
            (5, 'Dairy & Breakfast', 'milk', 'Milk, Butter, Cheese, Bread, Eggs, Cereals'),
            (6, 'Personal Care & Hygiene', 'sparkles', 'Soaps, Shampoos, Toothpaste, Sanitizers'),
            (7, 'Household & Cleaning', 'spray-can', 'Detergents, Dishwash, Floor Cleaners, Mosquito mats')
        ]
        for c in categories:
            db.execute("INSERT INTO categories (id, name, icon, description) VALUES (%s, %s, %s, %s);", c)

        # 4. Products with standard Indian Kirana barcodes
        products = [
            (1, '8901030383701', 'Tata Salt Vacuum Evaporated Iodized 1kg', 1, 22.0, 26.0, 28.0, 85, 15, 'packet', 0.0, 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=300'),
            (2, '8901058852333', 'Maggi 2-Minute Masala Noodles 70g', 3, 11.5, 14.0, 14.0, 140, 20, 'packet', 5.0, 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=300'),
            (3, '8901719101037', 'Parle-G Gold Glucose Biscuits 1kg', 3, 92.0, 110.0, 120.0, 45, 10, 'packet', 5.0, 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=300'),
            (4, '8906007280014', 'Fortune Sunlite Refined Sunflower Oil 1L Pouch', 2, 115.0, 138.0, 150.0, 60, 10, 'litre', 5.0, 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=300'),
            (5, '8901207010018', 'Aashirvaad Shudh Chakki Atta 5kg', 1, 210.0, 245.0, 265.0, 32, 8, 'packet', 0.0, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300'),
            (6, '8901030825270', 'Red Label Natural Care Tea 500g', 4, 255.0, 299.0, 330.0, 28, 6, 'packet', 5.0, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=300'),
            (7, '8901262010053', 'Amul Butter Pasteurised 500g', 5, 235.0, 265.0, 275.0, 18, 5, 'packet', 12.0, 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=300'),
            (8, '8901030010416', 'Surf Excel Quick Wash Detergent Powder 1kg', 7, 160.0, 195.0, 210.0, 35, 10, 'packet', 18.0, 'https://images.unsplash.com/photo-1585832770485-e68a5dbfad52?w=300'),
            (9, '8901314010512', 'Colgate Strong Teeth Dental Cream 200g', 6, 88.0, 108.0, 115.0, 52, 12, 'pcs', 12.0, 'https://images.unsplash.com/photo-1559591937-e109df535c34?w=300'),
            (10, '8901030582012', 'Dettol Original Bathing Soap Bar (Pack of 4x125g)', 6, 175.0, 210.0, 230.0, 4, 10, 'packet', 18.0, 'https://images.unsplash.com/photo-1607006314594-5256e2eb98b7?w=300'),
            (11, '8901725131233', 'Haldirams Nagpur Aloo Bhujia 400g', 3, 90.0, 110.0, 115.0, 6, 12, 'packet', 5.0, 'https://images.unsplash.com/photo-1621996346565-e3d5d6281781?w=300'),
            (12, '7622201723438', 'Cadbury Dairy Milk Silk Chocolate 150g', 3, 140.0, 175.0, 185.0, 40, 8, 'pcs', 18.0, 'https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=300'),
            (13, '8901063012210', 'Britannia Good Day Cashew Cookies 200g', 3, 38.0, 48.0, 50.0, 3, 10, 'packet', 5.0, 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=300'),
            (14, '8901526101111', 'Catch Sprinklers Table Black Pepper 100g', 2, 85.0, 105.0, 110.0, 22, 5, 'pcs', 5.0, 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=300'),
            (15, '8901030701109', 'Kissan Fresh Tomato Ketchup 950g', 3, 110.0, 135.0, 150.0, 25, 8, 'bottle', 12.0, 'https://images.unsplash.com/photo-1607532941433-304659e8198a?w=300')
        ]
        for p in products:
            db.execute("""
                INSERT INTO products (
                    id, barcode, name, category_id, purchase_price, selling_price, mrp, stock_quantity, min_stock_alert, unit, tax_rate, image_url
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
            """, p)

        # 5. Customers
        customers = [
            (1, 'Anil Verma', '+91 98211 44556', 'anil.verma@gmail.com', 'Flat 402, Shivam Apts, Station Road', 5, 2840.0),
            (2, 'Priya Kulkarni', '+91 99302 77889', 'priya.k@yahoo.com', 'B-12, Laxmi Niwas, Market Lane', 8, 4650.0),
            (3, 'Rajesh Gupta', '+91 98190 22334', 'rajesh.gupta@rediffmail.com', 'Shop 4, Main Bazaar', 12, 8920.0),
            (4, 'Sneha Patel', '+91 98701 55667', 'sneha.patel@outlook.com', 'Row House 9, Green Acres', 3, 1420.0),
            (5, 'Walk-in Customer', '9999999999', 'walkin@kirana.local', 'Store Counter', 45, 18500.0)
        ]
        for cust in customers:
            db.execute("""
                INSERT INTO customers (id, name, phone, email, address, total_visits, total_purchases)
                VALUES (%s, %s, %s, %s, %s, %s, %s);
            """, cust)

        # 6. Sample Initial Bills
        bills = [
            (1, 'INV-20261129-0001', 1, 1, 560.0, 'fixed', 20.0, 24.5, 564.5, 'completed', 'cash', 'Regular customer discount'),
            (2, 'INV-20261129-0002', 2, 1, 415.0, 'fixed', 0.0, 22.1, 437.1, 'completed', 'upi', 'UPI Reference: UPI84729103948'),
            (3, 'INV-20261130-0001', 3, 1, 840.0, 'percentage', 42.0, 41.2, 839.2, 'completed', 'upi', 'UPI Reference: UPI99812450012'),
            (4, 'INV-20261130-0002', 4, 2, 310.0, 'fixed', 10.0, 16.5, 316.5, 'completed', 'cash', 'Morning walk-in')
        ]
        for b in bills:
            db.execute("""
                INSERT INTO bills (
                    id, invoice_number, customer_id, cashier_id, subtotal, discount_type, discount_amount, tax_amount, grand_total, payment_status, payment_method, notes
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
            """, b)

        # 7. Bill Items
        bill_items = [
            (1, 1, 'Tata Salt Vacuum Evaporated Iodized 1kg', '8901030383701', 26.0, 2, 0.0, 0.0, 52.0),
            (1, 4, 'Fortune Sunlite Refined Sunflower Oil 1L Pouch', '8906007280014', 138.0, 2, 5.0, 13.8, 276.0),
            (1, 5, 'Aashirvaad Shudh Chakki Atta 5kg', '8901207010018', 245.0, 1, 0.0, 0.0, 245.0),
            (2, 6, 'Red Label Natural Care Tea 500g', '8901030825270', 299.0, 1, 5.0, 14.95, 299.0),
            (2, 3, 'Parle-G Gold Glucose Biscuits 1kg', '8901719101037', 110.0, 1, 5.0, 5.5, 110.0),
            (3, 7, 'Amul Butter Pasteurised 500g', '8901262010053', 265.0, 2, 12.0, 63.6, 530.0),
            (3, 12, 'Cadbury Dairy Milk Silk Chocolate 150g', '7622201723438', 175.0, 2, 18.0, 63.0, 350.0),
            (4, 2, 'Maggi 2-Minute Masala Noodles 70g', '8901058852333', 14.0, 5, 5.0, 3.5, 70.0),
            (4, 9, 'Colgate Strong Teeth Dental Cream 200g', '8901314010512', 108.0, 2, 12.0, 25.92, 216.0)
        ]
        for item in bill_items:
            db.execute("""
                INSERT INTO bill_items (bill_id, product_id, product_name, barcode, unit_price, quantity, tax_rate, tax_amount, total_price)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s);
            """, item)

        # 8. Payments
        payments = [
            (1, 'cash', 564.5, 'Cash Received ₹600, Change Returned ₹35.50', 'success'),
            (2, 'upi', 437.1, 'UPI Ref: 489201928371@okhdfcbank', 'success'),
            (3, 'upi', 839.2, 'UPI Ref: 593021948210@paytm', 'success'),
            (4, 'cash', 316.5, 'Cash Received ₹350, Change Returned ₹33.50', 'success')
        ]
        for p in payments:
            db.execute("""
                INSERT INTO payments (bill_id, payment_method, amount, transaction_reference, status)
                VALUES (%s, %s, %s, %s, %s);
            """, p)

        # 9. Inventory History
        inv_history = [
            (1, 100, 100, 'initial', 'STOCK-INIT-01', 'Initial warehouse stock import'),
            (1, -2, 98, 'sale', 'INV-20261129-0001', 'POS counter sale'),
            (4, 50, 50, 'initial', 'STOCK-INIT-01', 'Initial stock import'),
            (4, 20, 70, 'restock', 'PO-20261125-01', 'Received delivery from Fortune Distributor'),
            (4, -2, 68, 'sale', 'INV-20261129-0001', 'POS counter sale'),
            (10, -5, 4, 'sale', 'INV-20261128-0044', 'Sold 5 packs - stock dropped to low level'),
            (13, -8, 3, 'sale', 'INV-20261128-0050', 'Sold 8 packs - urgent reorder alert')
        ]
        for ih in inv_history:
            db.execute("""
                INSERT INTO inventory_history (product_id, change_quantity, remaining_stock, reason, reference_id, notes)
                VALUES (%s, %s, %s, %s, %s, %s);
            """, ih)

        print("[Seed] Seed data successfully committed.")
