from flask import Blueprint, request, jsonify
from backend.database import get_db, DB_ENGINE, create_schema_and_seed
from backend.utils.auth_helper import token_required
from backend.config import Config

settings_bp = Blueprint('settings', __name__, url_prefix='/api/settings')

@settings_bp.route('', methods=['GET'])
def get_settings():
    with get_db() as db:
        db.execute("SELECT * FROM store_settings WHERE id = 1;")
        settings = db.fetchone()
        if not settings:
            # Fallback defaults
            settings = {
                'store_name': 'Apna Smart Kirana Store',
                'tagline': 'Sabse Sasta, Sabse Accha Grocery Mart',
                'address': 'Shop No. 14-16, Sai Arcade, Station Road, Kalyan West, Mumbai - 421301',
                'phone': '+91 98200 12345',
                'email': 'contact@apnasmartkirana.com',
                'gstin': '27AABCS1429B1Z',
                'upi_id': 'smartkirana@upi',
                'currency_symbol': '₹',
                'tax_enabled': 1,
                'default_tax_rate': 5.0,
                'low_stock_threshold': 10,
                'receipt_footer': 'Thank you for shopping with us! Visit again.'
            }

    return jsonify({'success': True, 'settings': settings})

@settings_bp.route('', methods=['PUT'])
@token_required(['admin'])
def update_settings(current_user):
    data = request.get_json() or {}
    store_name = data.get('store_name', '').strip()
    tagline = data.get('tagline', '').strip()
    address = data.get('address', '').strip()
    phone = data.get('phone', '').strip()
    email = data.get('email', '').strip()
    gstin = data.get('gstin', '').strip()
    upi_id = data.get('upi_id', '').strip()
    currency_symbol = data.get('currency_symbol', '₹').strip()
    tax_enabled = 1 if data.get('tax_enabled', True) else 0
    default_tax_rate = float(data.get('default_tax_rate', 5.0))
    low_stock_threshold = int(data.get('low_stock_threshold', 10))
    receipt_footer = data.get('receipt_footer', '').strip()

    if not store_name:
        return jsonify({'success': False, 'message': 'Store name is required.'}), 400

    with get_db() as db:
        db.execute("""
            UPDATE store_settings SET
                store_name = %s,
                tagline = %s,
                address = %s,
                phone = %s,
                email = %s,
                gstin = %s,
                upi_id = %s,
                currency_symbol = %s,
                tax_enabled = %s,
                default_tax_rate = %s,
                low_stock_threshold = %s,
                receipt_footer = %s
            WHERE id = 1;
        """, (store_name, tagline, address, phone, email, gstin, upi_id, currency_symbol, tax_enabled, default_tax_rate, low_stock_threshold, receipt_footer))

    return jsonify({'success': True, 'message': 'Store settings updated successfully!'})

@settings_bp.route('/db-status', methods=['GET'])
@token_required()
def get_db_status(current_user):
    with get_db() as db:
        db.execute("SELECT COUNT(*) as c FROM products;")
        prod_count = (db.fetchone() or {}).get('c', 0)

        db.execute("SELECT COUNT(*) as c FROM bills;")
        bill_count = (db.fetchone() or {}).get('c', 0)

        db.execute("SELECT COUNT(*) as c FROM customers;")
        cust_count = (db.fetchone() or {}).get('c', 0)

    return jsonify({
        'success': True,
        'engine': db.engine.upper(),
        'mysql_configured_host': f"{Config.MYSQL_HOST}:{Config.MYSQL_PORT}",
        'database_name': Config.MYSQL_DB if db.engine == 'mysql' else str(Config.SQLITE_DB_PATH.name),
        'products_count': prod_count,
        'bills_count': bill_count,
        'customers_count': cust_count
    })

@settings_bp.route('/reset-demo', methods=['POST'])
@token_required(['admin'])
def reset_demo(current_user):
    try:
        create_schema_and_seed()
        return jsonify({'success': True, 'message': 'Demo database re-seeded successfully!'})
    except Exception as e:
        return jsonify({'success': False, 'message': f"Error resetting demo: {str(e)}"}), 500
