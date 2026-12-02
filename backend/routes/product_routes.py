
import random
import math
from flask import Blueprint, request, jsonify
from backend.database import get_db
from backend.utils.auth_helper import token_required

product_bp = Blueprint('products', __name__, url_prefix='/api')


# -------------------- INPUT HELPERS --------------------

def get_float(data, key, default=0):
    value = data.get(key, default)

    if value is None or (isinstance(value, str) and not value.strip()):
        value = default

    try:
        result = float(value)
        if not math.isfinite(result):
            raise ValueError
        return result
    except (ValueError, TypeError):
        raise ValueError(f"{key.replace('_', ' ').title()} must be a valid number.")


def get_int(data, key, default=0):
    value = data.get(key, default)

    if value is None or (isinstance(value, str) and not value.strip()):
        value = default

    try:
        result = int(value)
        return result
    except (ValueError, TypeError):
        raise ValueError(f"{key.replace('_', ' ').title()} must be a valid whole number.")


def get_text(data, key, default=''):
    value = data.get(key, default)
    return str(value if value is not None else default).strip()


def validate_product_prices(purchase_price, selling_price, mrp, tax_rate):
    if purchase_price < 0 or selling_price < 0 or mrp < 0:
        raise ValueError("Prices cannot be negative.")

    if tax_rate < 0 or tax_rate > 100:
        raise ValueError("Tax rate must be between 0 and 100.")


# -------------------- BARCODE GENERATOR --------------------

def generate_random_ean13():
    """Generate a 13-digit EAN-style barcode starting with 890."""
    body = "890" + "".join(
        str(random.randint(0, 9)) for _ in range(9)
    )

    checksum = sum(
        int(body[i]) * (1 if i % 2 == 0 else 3)
        for i in range(12)
    )

    check = (10 - (checksum % 10)) % 10
    return body + str(check)


# -------------------- GET PRODUCTS --------------------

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
            COALESCE(c.name, 'Uncategorized') AS category_name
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
        query += """
            AND p.stock_quantity > 0
            AND p.stock_quantity <= p.min_stock_alert
        """
    elif stock_filter == 'out_of_stock':
        query += " AND p.stock_quantity <= 0"

    sort_options = {
        'name_desc': "p.name DESC",
        'price_low': "p.selling_price ASC",
        'price_high': "p.selling_price DESC",
        'stock_low': "p.stock_quantity ASC",
        'stock_high': "p.stock_quantity DESC"
    }

    query += " ORDER BY " + sort_options.get(sort_by, "p.name ASC")

    with get_db() as db:
        db.execute(query, params)
        products = db.fetchall()

    return jsonify({
        'success': True,
        'count': len(products),
        'products': products
    })


# -------------------- GET PRODUCT BY BARCODE --------------------

@product_bp.route('/products/barcode/<barcode>', methods=['GET'])
@token_required()
def get_by_barcode(current_user, barcode):
    barcode = barcode.strip()

    with get_db() as db:
        db.execute("""
            SELECT
                p.*,
                COALESCE(c.name, 'Uncategorized') AS category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.barcode = %s AND p.is_active = 1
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


# -------------------- GENERATE BARCODE --------------------

@product_bp.route('/products/generate-barcode', methods=['GET'])
@token_required()
def get_new_barcode(current_user):
    with get_db() as db:
        for _ in range(10):
            new_code = generate_random_ean13()

            db.execute(
                "SELECT id FROM products WHERE barcode = %s",
                (new_code,)
            )

            if not db.fetchone():
                return jsonify({
                    'success': True,
                    'barcode': new_code
                })

    return jsonify({
        'success': True,
        'barcode': generate_random_ean13()
    })


# -------------------- CREATE PRODUCT --------------------

@product_bp.route('/products', methods=['POST'])
@token_required(['admin', 'manager'])
def create_product(current_user):
    data = request.get_json(silent=True) or {}

    try:
        barcode = get_text(data, 'barcode')
        name = get_text(data, 'name')
        category_id = data.get('category_id') or None

        purchase_price = get_float(data, 'purchase_price', 0)
        selling_price = get_float(data, 'selling_price', 0)
        mrp = get_float(data, 'mrp', selling_price)

        stock_quantity = get_int(data, 'stock_quantity', 0)
        min_stock_alert = get_int(data, 'min_stock_alert', 5)

        unit = get_text(data, 'unit', 'pcs') or 'pcs'
        tax_rate = get_float(data, 'tax_rate', 5.0)
        image_url = get_text(data, 'image_url')

        validate_product_prices(
            purchase_price, selling_price, mrp, tax_rate
        )

        if not name:
            return jsonify({
                'success': False,
                'message': 'Product name is required.'
            }), 400

        if stock_quantity < 0 or min_stock_alert < 0:
            return jsonify({
                'success': False,
                'message': 'Stock quantity and minimum stock alert cannot be negative.'
            }), 400

        if not barcode:
            barcode = generate_random_ean13()

    except ValueError as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 400

    with get_db() as db:
        # Check barcode uniqueness
        db.execute(
            "SELECT id FROM products WHERE barcode = %s",
            (barcode,)
        )

        if db.fetchone():
            return jsonify({
                'success': False,
                'message': f"A product with barcode '{barcode}' already exists!"
            }), 409

        # Insert new product
        db.execute("""
            INSERT INTO products (
                barcode,
                name,
                category_id,
                purchase_price,
                selling_price,
                mrp,
                stock_quantity,
                min_stock_alert,
                unit,
                tax_rate,
                image_url,
                is_active
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 1)
        """, (
            barcode,
            name,
            category_id,
            purchase_price,
            selling_price,
            mrp,
            stock_quantity,
            min_stock_alert,
            unit,
            tax_rate,
            image_url
        ))

        new_id = db.lastrowid

        # Record initial stock history
        if stock_quantity > 0:
            db.execute("""
                INSERT INTO inventory_history (
                    product_id,
                    change_quantity,
                    remaining_stock,
                    reason,
                    reference_id,
                    notes
                )
                VALUES (
                    %s, %s, %s,
                    'initial',
                    'PRODUCT-CREATE',
                    'Initial opening stock entry'
                )
            """, (new_id, stock_quantity, stock_quantity))

    return jsonify({
        'success': True,
        'message': f"Product '{name}' created successfully!",
        'product_id': new_id,
        'barcode': barcode
    }), 201


# -------------------- GET SINGLE PRODUCT --------------------

@product_bp.route('/products/<int:id>', methods=['GET'])
@token_required()
def get_product(current_user, id):
    with get_db() as db:
        db.execute("""
            SELECT
                p.*,
                COALESCE(c.name, 'Uncategorized') AS category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.id = %s
        """, (id,))

        product = db.fetchone()

    if not product:
        return jsonify({
            'success': False,
            'message': 'Product not found.'
        }), 404

    return jsonify({
        'success': True,
        'product': product
    })


# -------------------- UPDATE PRODUCT --------------------

@product_bp.route('/products/<int:id>', methods=['PUT'])
@token_required(['admin', 'manager'])
def update_product(current_user, id):
    data = request.get_json(silent=True) or {}

    try:
        barcode = get_text(data, 'barcode')
        name = get_text(data, 'name')
        category_id = data.get('category_id') or None

        purchase_price = get_float(data, 'purchase_price', 0)
        selling_price = get_float(data, 'selling_price', 0)
        mrp = get_float(data, 'mrp', selling_price)

        stock_quantity = get_int(data, 'stock_quantity', 0)
        min_stock_alert = get_int(data, 'min_stock_alert', 5)

        unit = get_text(data, 'unit', 'pcs') or 'pcs'
        tax_rate = get_float(data, 'tax_rate', 5.0)
        image_url = get_text(data, 'image_url')

        validate_product_prices(
            purchase_price, selling_price, mrp, tax_rate
        )

        if not name or not barcode:
            return jsonify({
                'success': False,
                'message': 'Product name and barcode are required.'
            }), 400

        if stock_quantity < 0 or min_stock_alert < 0:
            return jsonify({
                'success': False,
                'message': 'Stock quantity and minimum stock alert cannot be negative.'
            }), 400

    except ValueError as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 400

    with get_db() as db:
        # Check barcode uniqueness
        db.execute("""
            SELECT id
            FROM products
            WHERE barcode = %s AND id != %s
        """, (barcode, id))

        if db.fetchone():
            return jsonify({
                'success': False,
                'message': f"Barcode '{barcode}' is already used by another product!"
            }), 409

        # Get existing stock
        db.execute(
            "SELECT stock_quantity FROM products WHERE id = %s",
            (id,)
        )

        current_prod = db.fetchone()

        if not current_prod:
            return jsonify({
                'success': False,
                'message': 'Product not found.'
            }), 404

        old_stock = current_prod['stock_quantity']
        stock_diff = stock_quantity - old_stock

        # Update product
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
            WHERE id = %s
        """, (
            barcode,
            name,
            category_id,
            purchase_price,
            selling_price,
            mrp,
            stock_quantity,
            min_stock_alert,
            unit,
            tax_rate,
            image_url,
            id
        ))

        # Record stock adjustment
        if stock_diff != 0:
            db.execute("""
                INSERT INTO inventory_history (
                    product_id,
                    change_quantity,
                    remaining_stock,
                    reason,
                    reference_id,
                    notes
                )
                VALUES (
                    %s, %s, %s,
                    'adjustment',
                    'EDIT-PRODUCT',
                    'Stock adjusted during product edit'
                )
            """, (id, stock_diff, stock_quantity))

    return jsonify({
        'success': True,
        'message': f"Product '{name}' updated successfully!"
    })


# -------------------- DELETE PRODUCT --------------------

@product_bp.route('/products/<int:id>', methods=['DELETE'])
@token_required(['admin'])
def delete_product(current_user, id):
    with get_db() as db:
        db.execute(
            "SELECT id FROM bill_items WHERE product_id = %s LIMIT 1",
            (id,)
        )

        has_bills = db.fetchone()

        if has_bills:
            # Preserve historical billing records
            db.execute(
                "UPDATE products SET is_active = 0 WHERE id = %s",
                (id,)
            )
            msg = 'Product archived successfully (retained in historical sales).'

        else:
            db.execute(
                "DELETE FROM products WHERE id = %s",
                (id,)
            )
            msg = 'Product deleted successfully.'

    return jsonify({
        'success': True,
        'message': msg
    })


# -------------------- GET CATEGORIES --------------------

@product_bp.route('/categories', methods=['GET'])
@token_required()
def get_categories(current_user):
    with get_db() as db:
        db.execute("""
            SELECT
                c.*,
                COUNT(p.id) AS product_count
            FROM categories c
            LEFT JOIN products p
                ON c.id = p.category_id AND p.is_active = 1
            GROUP BY c.id
            ORDER BY c.name ASC
        """)

        categories = db.fetchall()

    return jsonify({
        'success': True,
        'categories': categories
    })


# -------------------- CREATE CATEGORY --------------------

@product_bp.route('/categories', methods=['POST'])
@token_required(['admin', 'manager'])
def create_category(current_user):
    data = request.get_json(silent=True) or {}

    name = get_text(data, 'name')
    icon = get_text(data, 'icon', 'package') or 'package'
    description = get_text(data, 'description')

    if not name:
        return jsonify({
            'success': False,
            'message': 'Category name is required.'
        }), 400

    with get_db() as db:
        db.execute(
            "SELECT id FROM categories WHERE name = %s",
            (name,)
        )

        if db.fetchone():
            return jsonify({
                'success': False,
                'message': f"Category '{name}' already exists!"
            }), 409

        db.execute("""
            INSERT INTO categories (name, icon, description)
            VALUES (%s, %s, %s)
        """, (name, icon, description))

        cat_id = db.lastrowid

    return jsonify({
        'success': True,
        'message': f"Category '{name}' created!",
        'category_id': cat_id
    }), 201
