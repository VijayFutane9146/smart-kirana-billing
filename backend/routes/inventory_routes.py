from flask import Blueprint, request, jsonify
from backend.database import get_db
from backend.utils.auth_helper import token_required

inventory_bp = Blueprint('inventory', __name__, url_prefix='/api/inventory')

@inventory_bp.route('/overview', methods=['GET'])
@token_required()
def get_inventory_overview(current_user):
    with get_db() as db:
        db.execute("""
            SELECT 
                COUNT(id) as total_products,
                COALESCE(SUM(stock_quantity), 0) as total_units_in_stock,
                COALESCE(SUM(stock_quantity * purchase_price), 0) as total_cost_value,
                COALESCE(SUM(stock_quantity * selling_price), 0) as total_retail_value,
                COUNT(CASE WHEN stock_quantity <= min_stock_alert AND stock_quantity > 0 THEN 1 END) as low_stock_count,
                COUNT(CASE WHEN stock_quantity <= 0 THEN 1 END) as out_of_stock_count
            FROM products
            WHERE is_active = 1;
        """)
        overview = db.fetchone() or {}

    return jsonify({
        'success': True,
        'overview': {
            'total_products': int(overview.get('total_products', 0)),
            'total_units_in_stock': int(overview.get('total_units_in_stock', 0)),
            'total_cost_value': round(float(overview.get('total_cost_value', 0)), 2),
            'total_retail_value': round(float(overview.get('total_retail_value', 0)), 2),
            'low_stock_count': int(overview.get('low_stock_count', 0)),
            'out_of_stock_count': int(overview.get('out_of_stock_count', 0))
        }
    })

@inventory_bp.route('/adjust', methods=['POST'])
@token_required(['admin', 'manager'])
def adjust_stock(current_user):
    data = request.get_json() or {}
    product_id = data.get('product_id')
    change_quantity = int(data.get('change_quantity', 0))
    reason = data.get('reason', 'adjustment').strip().lower()
    reference_id = data.get('reference_id', 'MANUAL-ADJ').strip()
    notes = data.get('notes', '').strip()

    if not product_id or change_quantity == 0:
        return jsonify({'success': False, 'message': 'Product ID and non-zero quantity change are required.'}), 400

    with get_db() as db:
        db.execute("SELECT id, name, stock_quantity FROM products WHERE id = %s AND is_active = 1;", (product_id,))
        prod = db.fetchone()
        if not prod:
            return jsonify({'success': False, 'message': 'Product not found.'}), 404

        new_stock = prod['stock_quantity'] + change_quantity
        if new_stock < 0:
            return jsonify({'success': False, 'message': f"Cannot reduce stock below zero! Current stock is {prod['stock_quantity']}."}), 400

        # Update product
        db.execute("UPDATE products SET stock_quantity = %s WHERE id = %s;", (new_stock, product_id))

        # Log history
        db.execute("""
            INSERT INTO inventory_history (
                product_id, change_quantity, remaining_stock, reason, reference_id, notes
            ) VALUES (%s, %s, %s, %s, %s, %s);
        """, (product_id, change_quantity, new_stock, reason, reference_id, notes))

    return jsonify({
        'success': True,
        'message': f"Stock for '{prod['name']}' updated to {new_stock}!",
        'new_stock': new_stock
    })

@inventory_bp.route('/history', methods=['GET'])
@token_required()
def get_inventory_history(current_user):
    product_id = request.args.get('product_id')
    reason = request.args.get('reason')
    limit = int(request.args.get('limit', 100))

    query = """
        SELECT 
            ih.*,
            p.name as product_name,
            p.barcode,
            p.unit
        FROM inventory_history ih
        JOIN products p ON ih.product_id = p.id
        WHERE 1=1
    """
    params = []

    if product_id:
        query += " AND ih.product_id = %s"
        params.append(product_id)

    if reason and reason != 'all':
        query += " AND ih.reason = %s"
        params.append(reason)

    query += " ORDER BY ih.created_at DESC LIMIT %s;"
    params.append(limit)

    with get_db() as db:
        db.execute(query, params)
        history = db.fetchall()

    return jsonify({'success': True, 'count': len(history), 'history': history})
