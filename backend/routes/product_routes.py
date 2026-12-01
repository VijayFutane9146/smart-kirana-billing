import random
from flask import Blueprint, request, jsonify
from backend.database import get_db
from backend.utils.auth_helper import token_required

product_bp = Blueprint('products', __name__, url_prefix='/api')

def generate_random_ean13():
    """Generates a pseudo-random 13-digit EAN barcode starting with 890 (India)."""
    body = "890" + "".join([str(random.randint(0, 9)) for _ in range(9)])
    # Calculate checksum digit
    s = sum(int(body[i]) * (1 if i % 2 == 0 else 3) for i in range(12))
    check = (10 - (s % 10)) % 10
    return body + str(check)

@product_bp.route('/products', methods=['GET'])
@token_required()
def get_products(current_user):
    search = request.args.get('search', '').strip()
    category_id = request.args.get('category_id')
    stock_filter = request.args.get('stock_filter', 'all')
    sort_by = request.args.get('sort_by', 'name_asc')

    query = """
        SELECT 
            p.*,
            COALESCE(c.name, 'Uncategorized') as category_name
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.is_active = 1
    """
    params = []

    if search:
        query += " AND (p.name LIKE %s OR p.barcode LIKE %s)"
        params.extend([f"%{search}%", f"%{search}%"])

    if category_id and category_id != 'all':
        query += " AND p.category_id = %s"
        params.append(category_id)

    if stock_filter == 'low_stock':
        query += " AND p.stock_quantity > 0 AND p.stock_quantity <= p.min_stock_alert"
    elif stock_filter == 'out_of_stock':
        query += " AND p.stock_quantity <= 0"

    # Sorting
    if sort_by == 'name_desc':
        query += " ORDER BY p.name DESC"
    elif sort_by == 'price_low':
        query += " ORDER BY p.selling_price ASC"
    elif sort_by == 'price_high':
        query += " ORDER BY p.selling_price DESC"
    elif sort_by == 'stock_low':
        query += " ORDER BY p.stock_quantity ASC"
    elif sort_by == 'stock_high':
        query += " ORDER BY p.stock_quantity DESC"
    else:
        query += " ORDER BY p.name ASC"

    with get_db() as db:
        db.execute(query, params)
        products = db.fetchall()

    return jsonify({
        'success': True,
        'count': len(products),
        'products': products
    })

@product_bp.route('/products/barcode/<barcode>', methods=['GET'])
@token_required()
def get_by_barcode(current_user, barcode):
    barcode = barcode.strip()
    with get_db() as db:
        db.execute("""
            SELECT 
                p.*,
                COALESCE(c.name, 'Uncategorized') as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.barcode = %s AND p.is_active = 1;
        """, (barcode,))
        product = db.fetchone()

    if not product:
        return jsonify({
            'success': False,
            'message': f"No product found for barcode '{barcode}'.",
            'barcode': barcode
        }), 404

    return jsonify({
        'success': True,
        'product': product
    })

@product_bp.route('/products/generate-barcode', methods=['GET'])
@token_required()
def get_new_barcode(current_user):
    with get_db() as db:
        for _ in range(10):
            new_code = generate_random_ean13()
            db.execute("SELECT id FROM products WHERE barcode = %s;", (new_code,))
            if not db.fetchone():
                return jsonify({'success': True, 'barcode': new_code})
    return jsonify({'success': True, 'barcode': generate_random_ean13()})

@product_bp.route('/products', methods=['POST'])
@token_required(['admin', 'manager'])
def create_product(current_user):
    data = request.get_json() or {}
    barcode = data.get('barcode', '').strip()
    name = data.get('name', '').strip()
    category_id = data.get('category_id') or None
    purchase_price = float(data.get('purchase_price', 0))
    selling_price = float(data.get('selling_price', 0))
    mrp = float(data.get('mrp', selling_price))
    stock_quantity = int(data.get('stock_quantity', 0))
    min_stock_alert = int(data.get('min_stock_alert', 5))
    unit = data.get('unit', 'pcs')
    tax_rate = float(data.get('tax_rate', 5.0))
    image_url = data.get('image_url', '').strip()

    if not barcode:
        barcode = generate_random_ean13()

    if not name:
        return jsonify({'success': False, 'message': 'Product name is required.'}), 400

    if selling_price < 0 or purchase_price < 0:
        return jsonify({'success': False, 'message': 'Prices cannot be negative.'}), 400

    with get_db() as db:
        # Check barcode uniqueness
        db.execute("SELECT id FROM products WHERE barcode = %s;", (barcode,))
        if db.fetchone():
            return jsonify({'success': False, 'message': f"A product with barcode '{barcode}' already exists!"}), 409

        db.execute("""
            INSERT INTO products (
                barcode, name, category_id, purchase_price, selling_price, mrp, 
                stock_quantity, min_stock_alert, unit, tax_rate, image_url, is_active
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 1);
        """, (barcode, name, category_id, purchase_price, selling_price, mrp, stock_quantity, min_stock_alert, unit, tax_rate, image_url))
        new_id = db.lastrowid

        # Record initial stock history
        if stock_quantity > 0:
            db.execute("""
                INSERT INTO inventory_history (
                    product_id, change_quantity, remaining_stock, reason, reference_id, notes
                ) VALUES (%s, %s, %s, 'initial', 'PRODUCT-CREATE', 'Initial opening stock entry');
            """, (new_id, stock_quantity, stock_quantity))

    return jsonify({
        'success': True,
        'message': f"Product '{name}' created successfully!",
        'product_id': new_id,
        'barcode': barcode
    }), 201

@product_bp.route('/products/<int:id>', methods=['GET'])
@token_required()
def get_product(current_user, id):
    with get_db() as db:
        db.execute("""
            SELECT 
                p.*,
                COALESCE(c.name, 'Uncategorized') as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.id = %s;
        """, (id,))
        product = db.fetchone()

    if not product:
        return jsonify({'success': False, 'message': 'Product not found.'}), 404

    return jsonify({'success': True, 'product': product})

@product_bp.route('/products/<int:id>', methods=['PUT'])
@token_required(['admin', 'manager'])
def update_product(current_user, id):
    data = request.get_json() or {}
    barcode = data.get('barcode', '').strip()
    name = data.get('name', '').strip()
    category_id = data.get('category_id') or None
    purchase_price = float(data.get('purchase_price', 0))
    selling_price = float(data.get('selling_price', 0))
    mrp = float(data.get('mrp', selling_price))
    stock_quantity = int(data.get('stock_quantity', 0))
    min_stock_alert = int(data.get('min_stock_alert', 5))
    unit = data.get('unit', 'pcs')
    tax_rate = float(data.get('tax_rate', 5.0))
    image_url = data.get('image_url', '').strip()

    if not name or not barcode:
        return jsonify({'success': False, 'message': 'Product name and barcode are required.'}), 400

    with get_db() as db:
        # Check barcode uniqueness with other products
        db.execute("SELECT id FROM products WHERE barcode = %s AND id != %s;", (barcode, id))
        if db.fetchone():
            return jsonify({'success': False, 'message': f"Barcode '{barcode}' is already used by another product!"}), 409

        # Fetch current stock to log any difference
        db.execute("SELECT stock_quantity FROM products WHERE id = %s;", (id,))
        current_prod = db.fetchone()
        if not current_prod:
            return jsonify({'success': False, 'message': 'Product not found.'}), 404

        old_stock = current_prod['stock_quantity']
        stock_diff = stock_quantity - old_stock

        db.execute("""
            UPDATE products SET 
                barcode = %s,
                name = %s,
                category_id = %s,
                purchase_price = %s,
                selling_price = %s,
                mrp = %s,
                stock_quantity = %s,
                min_stock_alert = %s,
                unit = %s,
                tax_rate = %s,
                image_url = %s
            WHERE id = %s;
        """, (barcode, name, category_id, purchase_price, selling_price, mrp, stock_quantity, min_stock_alert, unit, tax_rate, image_url, id))

        if stock_diff != 0:
            db.execute("""
                INSERT INTO inventory_history (
                    product_id, change_quantity, remaining_stock, reason, reference_id, notes
                ) VALUES (%s, %s, %s, 'adjustment', 'EDIT-PRODUCT', 'Stock adjusted during product edit');
            """, (id, stock_diff, stock_quantity))

    return jsonify({'success': True, 'message': f"Product '{name}' updated successfully!"})

@product_bp.route('/products/<int:id>', methods=['DELETE'])
@token_required(['admin'])
def delete_product(current_user, id):
    with get_db() as db:
        # Check if product is in bills
        db.execute("SELECT id FROM bill_items WHERE product_id = %s LIMIT 1;", (id,))
        has_bills = db.fetchone()

        if has_bills:
            # Soft delete so billing history stays intact
            db.execute("UPDATE products SET is_active = 0 WHERE id = %s;", (id,))
            msg = 'Product archived successfully (retained in historical sales).'
        else:
            db.execute("DELETE FROM products WHERE id = %s;", (id,))
            msg = 'Product deleted successfully.'

    return jsonify({'success': True, 'message': msg})

@product_bp.route('/categories', methods=['GET'])
@token_required()
def get_categories(current_user):
    with get_db() as db:
        db.execute("""
            SELECT 
                c.*,
                COUNT(p.id) as product_count
            FROM categories c
            LEFT JOIN products p ON c.id = p.category_id AND p.is_active = 1
            GROUP BY c.id
            ORDER BY c.name ASC;
        """)
        categories = db.fetchall()

    return jsonify({'success': True, 'categories': categories})

@product_bp.route('/categories', methods=['POST'])
@token_required(['admin', 'manager'])
def create_category(current_user):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    icon = data.get('icon', 'package').strip()
    description = data.get('description', '').strip()

    if not name:
        return jsonify({'success': False, 'message': 'Category name is required.'}), 400

    with get_db() as db:
        db.execute("SELECT id FROM categories WHERE name = %s;", (name,))
        if db.fetchone():
            return jsonify({'success': False, 'message': f"Category '{name}' already exists!"}), 409

        db.execute("INSERT INTO categories (name, icon, description) VALUES (%s, %s, %s);", (name, icon, description))
        cat_id = db.lastrowid

    return jsonify({'success': True, 'message': f"Category '{name}' created!", 'category_id': cat_id}), 201
