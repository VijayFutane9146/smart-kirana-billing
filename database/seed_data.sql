-- =======================================================
-- Smart Kirana Billing System - Seed Data (MySQL)
-- =======================================================

USE smart_kirana;

-- Default Settings
INSERT INTO store_settings (id, store_name, tagline, address, phone, email, gstin, upi_id, currency_symbol, tax_enabled, default_tax_rate, low_stock_threshold, receipt_footer)
VALUES (1, 'Apna Smart Kirana Store', 'Sabse Sasta, Sabse Accha Grocery Mart', 'Shop No. 14-16, Sai Arcade, Station Road, Kalyan West, Mumbai - 421301', '+91 98200 12345', 'contact@apnasmartkirana.com', '27AABCS1429B1Z', 'apnakirana@upi', '₹', 1, 5.00, 10, 'Thank you for shopping with us! No returns on opened items. Visit again!')
ON DUPLICATE KEY UPDATE store_name=VALUES(store_name);

-- Default Admin User (Password is 'admin123' hashed with pbkdf2:sha256)
-- Werkzeug pbkdf2:sha256 hash for 'admin123'
INSERT INTO users (id, username, email, password_hash, full_name, role, phone, is_active)
VALUES 
(1, 'admin', 'admin@smartkirana.com', 'scrypt:32768:8:1$7U6iA8o4J5X3W7P9$f90117f7b88df0dcbfa456108e4d2bfb992dc7a98bc36829705a5a1f6a004652431718ec25fbe37ee4828131d279761cb7032d665fec7dbd094b8e05cb6b3cb9', 'Ramesh Sharma (Admin)', 'admin', '+91 98200 11111', 1),
(2, 'cashier1', 'cashier1@smartkirana.com', 'scrypt:32768:8:1$7U6iA8o4J5X3W7P9$f90117f7b88df0dcbfa456108e4d2bfb992dc7a98bc36829705a5a1f6a004652431718ec25fbe37ee4828131d279761cb7032d665fec7dbd094b8e05cb6b3cb9', 'Sunil Kumar', 'cashier', '+91 98200 22222', 1)
ON DUPLICATE KEY UPDATE username=VALUES(username);

-- Categories
INSERT INTO categories (id, name, icon, description) VALUES
(1, 'Daily Essentials & Atta', 'wheat', 'Atta, Maida, Besan, Rice, Dal & Grains'),
(2, 'Oils, Ghee & Masalas', 'flame', 'Cooking oils, Mustard oil, Desi Ghee, Spices'),
(3, 'Snacks & Biscuits', 'cookie', 'Biscuits, Namkeen, Chips, Chocolates, Cookies'),
(4, 'Beverages & Tea', 'coffee', 'Tea, Coffee, Health Drinks, Soft Drinks, Juices'),
(5, 'Dairy & Breakfast', 'milk', 'Milk, Butter, Cheese, Bread, Eggs, Cereals'),
(6, 'Personal Care & Hygiene', 'sparkles', 'Soaps, Shampoos, Toothpaste, Sanitizers'),
(7, 'Household & Cleaning', 'spray-can', 'Detergents, Dishwash, Floor Cleaners, Mosquito mats')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Products with standard Kirana EAN-13 barcodes
INSERT INTO products (id, barcode, name, category_id, purchase_price, selling_price, mrp, stock_quantity, min_stock_alert, unit, tax_rate, image_url) VALUES
(1, '8901030383701', 'Tata Salt Vacuum Evaporated Iodized 1kg', 1, 22.00, 26.00, 28.00, 85, 15, 'packet', 0.00, 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=300'),
(2, '8901058852333', 'Maggi 2-Minute Masala Noodles 70g', 3, 11.50, 14.00, 14.00, 140, 20, 'packet', 5.00, 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=300'),
(3, '8901719101037', 'Parle-G Gold Glucose Biscuits 1kg', 3, 92.00, 110.00, 120.00, 45, 10, 'packet', 5.00, 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=300'),
(4, '8906007280014', 'Fortune Sunlite Refined Sunflower Oil 1L Pouch', 2, 115.00, 138.00, 150.00, 60, 10, 'litre', 5.00, 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=300'),
(5, '8901207010018', 'Aashirvaad Shudh Chakki Atta 5kg', 1, 210.00, 245.00, 265.00, 32, 8, 'packet', 0.00, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300'),
(6, '8901030825270', 'Red Label Natural Care Tea 500g', 4, 255.00, 299.00, 330.00, 28, 6, 'packet', 5.00, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=300'),
(7, '8901262010053', 'Amul Butter Pasteurised 500g', 5, 235.00, 265.00, 275.00, 18, 5, 'packet', 12.00, 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=300'),
(8, '8901030010416', 'Surf Excel Quick Wash Detergent Powder 1kg', 7, 160.00, 195.00, 210.00, 35, 10, 'packet', 18.00, 'https://images.unsplash.com/photo-1585832770485-e68a5dbfad52?w=300'),
(9, '8901314010512', 'Colgate Strong Teeth Dental Cream 200g', 6, 88.00, 108.00, 115.00, 52, 12, 'pcs', 12.00, 'https://images.unsplash.com/photo-1559591937-e109df535c34?w=300'),
(10, '8901030582012', 'Dettol Original Bathing Soap Bar (Pack of 4x125g)', 6, 175.00, 210.00, 230.00, 4, 10, 'packet', 18.00, 'https://images.unsplash.com/photo-1607006314594-5256e2eb98b7?w=300'),
(11, '8901725131233', 'Haldirams Nagpur Aloo Bhujia 400g', 3, 90.00, 110.00, 115.00, 6, 12, 'packet', 5.00, 'https://images.unsplash.com/photo-1621996346565-e3d5d6281781?w=300'),
(12, '7622201723438', 'Cadbury Dairy Milk Silk Chocolate 150g', 3, 140.00, 175.00, 185.00, 40, 8, 'pcs', 18.00, 'https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=300'),
(13, '8901063012210', 'Britannia Good Day Cashew Cookies 200g', 3, 38.00, 48.00, 50.00, 3, 10, 'packet', 5.00, 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=300'),
(14, '8901526101111', 'Catch Sprinklers Table Black Pepper 100g', 2, 85.00, 105.00, 110.00, 22, 5, 'pcs', 5.00, 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=300'),
(15, '8901030701109', 'Kissan Fresh Tomato Ketchup 950g', 3, 110.00, 135.00, 150.00, 25, 8, 'bottle', 12.00, 'https://images.unsplash.com/photo-1607532941433-304659e8198a?w=300')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Sample Customers
INSERT INTO customers (id, name, phone, email, address, total_visits, total_purchases) VALUES
(1, 'Anil Verma', '+91 98211 44556', 'anil.verma@gmail.com', 'Flat 402, Shivam Apts, Station Road', 5, 2840.00),
(2, 'Priya Kulkarni', '+91 99302 77889', 'priya.k@yahoo.com', 'B-12, Laxmi Niwas, Market Lane', 8, 4650.00),
(3, 'Rajesh Gupta', '+91 98190 22334', 'rajesh.gupta@rediffmail.com', 'Shop 4, Main Bazaar', 12, 8920.00),
(4, 'Sneha Patel', '+91 98701 55667', 'sneha.patel@outlook.com', 'Row House 9, Green Acres', 3, 1420.00),
(5, 'Walk-in Customer', '9999999999', 'walkin@kirana.local', 'Store Counter', 45, 18500.00)
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Sample Initial Bills
INSERT INTO bills (id, invoice_number, customer_id, cashier_id, subtotal, discount_type, discount_amount, tax_amount, grand_total, payment_status, payment_method, notes, created_at)
VALUES 
(1, 'INV-20261129-0001', 1, 1, 560.00, 'fixed', 20.00, 24.50, 564.50, 'completed', 'cash', 'Regular customer discount', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'INV-20261129-0002', 2, 1, 415.00, 'fixed', 0.00, 22.10, 437.10, 'completed', 'upi', 'UPI Reference: UPI84729103948', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(3, 'INV-20261130-0001', 3, 1, 840.00, 'percentage', 42.00, 41.20, 839.20, 'completed', 'upi', 'UPI Reference: UPI99812450012', DATE_SUB(NOW(), INTERVAL 3 HOUR)),
(4, 'INV-20261130-0002', 4, 2, 310.00, 'fixed', 10.00, 16.50, 316.50, 'completed', 'cash', 'Morning walk-in', DATE_SUB(NOW(), INTERVAL 1 HOUR))
ON DUPLICATE KEY UPDATE invoice_number=VALUES(invoice_number);

-- Bill Items
INSERT INTO bill_items (bill_id, product_id, product_name, barcode, unit_price, quantity, tax_rate, tax_amount, total_price) VALUES
(1, 1, 'Tata Salt Vacuum Evaporated Iodized 1kg', '8901030383701', 26.00, 2, 0.00, 0.00, 52.00),
(1, 4, 'Fortune Sunlite Refined Sunflower Oil 1L Pouch', '8906007280014', 138.00, 2, 5.00, 13.80, 276.00),
(1, 5, 'Aashirvaad Shudh Chakki Atta 5kg', '8901207010018', 245.00, 1, 0.00, 0.00, 245.00),
(2, 6, 'Red Label Natural Care Tea 500g', '8901030825270', 299.00, 1, 5.00, 14.95, 299.00),
(2, 3, 'Parle-G Gold Glucose Biscuits 1kg', '8901719101037', 110.00, 1, 5.00, 5.50, 110.00),
(3, 7, 'Amul Butter Pasteurised 500g', '8901262010053', 265.00, 2, 12.00, 63.60, 530.00),
(3, 12, 'Cadbury Dairy Milk Silk Chocolate 150g', '7622201723438', 175.00, 2, 18.00, 63.00, 350.00),
(4, 2, 'Maggi 2-Minute Masala Noodles 70g', '8901058852333', 14.00, 5, 5.00, 3.50, 70.00),
(4, 9, 'Colgate Strong Teeth Dental Cream 200g', '8901314010512', 108.00, 2, 12.00, 25.92, 216.00)
ON DUPLICATE KEY UPDATE product_name=VALUES(product_name);

-- Payments
INSERT INTO payments (bill_id, payment_method, amount, transaction_reference, status, payment_date) VALUES
(1, 'cash', 564.50, 'Cash Received ₹600, Change Returned ₹35.50', 'success', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'upi', 437.10, 'UPI Ref: 489201928371@okhdfcbank', 'success', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(3, 'upi', 839.20, 'UPI Ref: 593021948210@paytm', 'success', DATE_SUB(NOW(), INTERVAL 3 HOUR)),
(4, 'cash', 316.50, 'Cash Received ₹350, Change Returned ₹33.50', 'success', DATE_SUB(NOW(), INTERVAL 1 HOUR))
ON DUPLICATE KEY UPDATE amount=VALUES(amount);

-- Inventory History
INSERT INTO inventory_history (product_id, change_quantity, remaining_stock, reason, reference_id, notes, created_at) VALUES
(1, 100, 100, 'initial', 'STOCK-INIT-01', 'Initial warehouse stock import', DATE_SUB(NOW(), INTERVAL 7 DAY)),
(1, -2, 98, 'sale', 'INV-20261129-0001', 'POS counter sale', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(4, 50, 50, 'initial', 'STOCK-INIT-01', 'Initial stock import', DATE_SUB(NOW(), INTERVAL 7 DAY)),
(4, 20, 70, 'restock', 'PO-20261125-01', 'Received delivery from Fortune Distributor', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(4, -2, 68, 'sale', 'INV-20261129-0001', 'POS counter sale', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(10, -5, 4, 'sale', 'INV-20261128-0044', 'Sold 5 packs - stock dropped to low level', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(13, -8, 3, 'sale', 'INV-20261128-0050', 'Sold 8 packs - urgent reorder alert', DATE_SUB(NOW(), INTERVAL 2 DAY))
ON DUPLICATE KEY UPDATE reason=VALUES(reason);
