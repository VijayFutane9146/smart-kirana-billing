from flask import Blueprint, request, jsonify
from backend.database import get_db
from backend.utils.auth_helper import token_required

customer_bp = Blueprint('customers', __name__, url_prefix='/api/customers')

@customer_bp.route('', methods=['GET'])
@token_required()
def get_customers(current_user):
    search = request.args.get('search', '').strip()
    query = """
        SELECT * FROM customers
        WHERE 1=1
    """
    params = []
    if search:
        query += " AND (name LIKE %s OR phone LIKE %s OR email LIKE %s)"
        params.extend([f"%{search}%", f"%{search}%", f"%{search}%"])

    query += " ORDER BY total_purchases DESC, total_visits DESC;"

    with get_db() as db:
        db.execute(query, params)
        customers = db.fetchall()

    return jsonify({'success': True, 'count': len(customers), 'customers': customers})

@customer_bp.route('/<int:id>', methods=['GET'])
@token_required()
def get_customer(current_user, id):
    with get_db() as db:
        db.execute("SELECT * FROM customers WHERE id = %s;", (id,))
        customer = db.fetchone()

    if not customer:
        return jsonify({'success': False, 'message': 'Customer not found.'}), 404

    return jsonify({'success': True, 'customer': customer})

@customer_bp.route('', methods=['POST'])
@token_required()
def create_customer(current_user):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    email = data.get('email', '').strip()
    address = data.get('address', '').strip()

    if not name or not phone:
        return jsonify({'success': False, 'message': 'Customer name and phone number are required.'}), 400

    with get_db() as db:
        db.execute("SELECT id FROM customers WHERE phone = %s;", (phone,))
        if db.fetchone():
            return jsonify({'success': False, 'message': f"Customer with phone '{phone}' already exists!"}), 409

        db.execute("""
            INSERT INTO customers (name, phone, email, address, total_visits, total_purchases)
            VALUES (%s, %s, %s, %s, 0, 0.0);
        """, (name, phone, email, address))
        cust_id = db.lastrowid

    return jsonify({'success': True, 'message': f"Customer '{name}' added successfully!", 'customer_id': cust_id}), 201

@customer_bp.route('/<int:id>', methods=['PUT'])
@token_required()
def update_customer(current_user, id):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    email = data.get('email', '').strip()
    address = data.get('address', '').strip()

    if not name or not phone:
        return jsonify({'success': False, 'message': 'Customer name and phone number are required.'}), 400

    with get_db() as db:
        db.execute("SELECT id FROM customers WHERE phone = %s AND id != %s;", (phone, id))
        if db.fetchone():
            return jsonify({'success': False, 'message': f"Phone '{phone}' is already registered with another customer!"}), 409

        db.execute("""
            UPDATE customers SET name = %s, phone = %s, email = %s, address = %s WHERE id = %s;
        """, (name, phone, email, address, id))

    return jsonify({'success': True, 'message': 'Customer updated successfully!'})

@customer_bp.route('/<int:id>/history', methods=['GET'])
@token_required()
def get_customer_history(current_user, id):
    with get_db() as db:
        db.execute("SELECT * FROM customers WHERE id = %s;", (id,))
        customer = db.fetchone()
        if not customer:
            return jsonify({'success': False, 'message': 'Customer not found.'}), 404

        db.execute("""
            SELECT 
                b.id,
                b.invoice_number,
                b.grand_total,
                b.payment_status,
                b.payment_method,
                b.created_at,
                COUNT(bi.id) as item_count
            FROM bills b
            LEFT JOIN bill_items bi ON b.id = bi.bill_id
            WHERE b.customer_id = %s
            GROUP BY b.id
            ORDER BY b.created_at DESC;
        """, (id,))
        bills = db.fetchall()

    return jsonify({
        'success': True,
        'customer': customer,
        'bills': bills
    })
