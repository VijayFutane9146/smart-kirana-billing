
from flask import Blueprint, request, jsonify
from backend.database import get_db
from backend.utils.auth_helper import token_required
from backend.utils.helpers import generate_invoice_number

billing_bp = Blueprint('billing', __name__, url_prefix='/api')


# =========================================================
# POS CHECKOUT - CREATE NEW BILL
# =========================================================

@billing_bp.route('/pos/checkout', methods=['POST'])
@token_required()
def pos_checkout(current_user):

    data = request.get_json() or {}

    items = data.get('items', [])
    customer_id = data.get('customer_id')
    new_customer = data.get('new_customer')

    payment_method = data.get('payment_method', 'cash').lower()
    discount_type = data.get('discount_type', 'fixed')
    discount_val = float(data.get('discount_val', 0.0))

    notes = data.get('notes', '').strip()
    payment_ref = data.get('payment_ref', '')

    if not items:
        return jsonify({
            'success': False,
            'message': 'Cart is empty. Please add products to bill.'
        }), 400

    with get_db() as db:

        # Create new customer if required
        if not customer_id and new_customer and new_customer.get('phone'):

            cust_phone = new_customer.get('phone', '').strip()
            cust_name = new_customer.get('name', 'Customer').strip() or 'Customer'
            cust_email = new_customer.get('email', '').strip()
            cust_address = new_customer.get('address', '').strip()

            db.execute(
                "SELECT id FROM customers WHERE phone = %s;",
                (cust_phone,)
            )

            existing = db.fetchone()

            if existing:
                customer_id = existing['id']

            else:
                db.execute("""
                    INSERT INTO customers
                    (name, phone, email, address, total_visits, total_purchases)
                    VALUES (%s, %s, %s, %s, 0, 0.0);
                """, (
                    cust_name,
                    cust_phone,
                    cust_email,
                    cust_address
                ))

                customer_id = db.lastrowid

        # Calculate totals and check stock
        subtotal = 0.0
        total_tax = 0.0
        prepared_items = []

        for item in items:

            p_id = item.get('product_id')
            qty = int(item.get('quantity', 1))

            if qty <= 0:
                continue

            db.execute("""
                SELECT id, name, barcode, selling_price,
                       stock_quantity, tax_rate
                FROM products
                WHERE id = %s AND is_active = 1;
            """, (p_id,))

            prod = db.fetchone()

            if not prod:
                return jsonify({
                    'success': False,
                    'message': f"Product ID {p_id} not found or inactive."
                }), 400

            if prod['stock_quantity'] < qty:
                return jsonify({
                    'success': False,
                    'message': (
                        f"Insufficient stock for '{prod['name']}'! "
                        f"Requested {qty}, but only "
                        f"{prod['stock_quantity']} available."
                    )
                }), 400

            unit_price = float(prod['selling_price'])

            item_subtotal = round(unit_price * qty, 2)

            tax_rate = float(prod.get('tax_rate') or 0.0)

            item_tax = round(
                (item_subtotal * tax_rate) / 100.0, 2
            )

            item_total = round(item_subtotal + item_tax, 2)

            subtotal += item_subtotal
            total_tax += item_tax

            prepared_items.append({
                'product_id': prod['id'],
                'product_name': prod['name'],
                'barcode': prod['barcode'],
                'unit_price': unit_price,
                'quantity': qty,
                'tax_rate': tax_rate,
                'tax_amount': item_tax,
                'total_price': item_total,
                'new_stock': prod['stock_quantity'] - qty
            })

        # Calculate discount
        if discount_type == 'percentage':
            discount_amount = round(
                (subtotal * discount_val) / 100.0, 2
            )
        else:
            discount_amount = round(
                min(discount_val, subtotal), 2
            )

        grand_total = max(
            0.0,
            round(subtotal + total_tax - discount_amount, 2)
        )

        # Generate invoice number
        invoice_number = generate_invoice_number()

        # Insert bill
        db.execute("""
            INSERT INTO bills (
                invoice_number,
                customer_id,
                cashier_id,
                subtotal,
                discount_type,
                discount_amount,
                tax_amount,
                grand_total,
                payment_status,
                payment_method,
                notes
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s,
                    'completed', %s, %s);
        """, (
            invoice_number,
            customer_id,
            current_user['id'],
            subtotal,
            discount_type,
            discount_amount,
            total_tax,
            grand_total,
            payment_method,
            notes
        ))

        bill_id = db.lastrowid

        # Insert bill items and update stock
        for p_item in prepared_items:

            db.execute("""
                INSERT INTO bill_items (
                    bill_id,
                    product_id,
                    product_name,
                    barcode,
                    unit_price,
                    quantity,
                    tax_rate,
                    tax_amount,
                    total_price
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s);
            """, (
                bill_id,
                p_item['product_id'],
                p_item['product_name'],
                p_item['barcode'],
                p_item['unit_price'],
                p_item['quantity'],
                p_item['tax_rate'],
                p_item['tax_amount'],
                p_item['total_price']
            ))

            db.execute("""
                UPDATE products
                SET stock_quantity = %s
                WHERE id = %s;
            """, (
                p_item['new_stock'],
                p_item['product_id']
            ))

            # Inventory history
            db.execute("""
                INSERT INTO inventory_history (
                    product_id,
                    change_quantity,
                    remaining_stock,
                    reason,
                    reference_id,
                    notes
                )
                VALUES (%s, %s, %s, 'sale', %s, 'POS counter bill');
            """, (
                p_item['product_id'],
                -p_item['quantity'],
                p_item['new_stock'],
                invoice_number
            ))

        # Payment reference
        if not payment_ref:

            if payment_method == 'cash':
                payment_ref = f"Cash Tendered: ₹{grand_total}"

            elif payment_method == 'upi':
                payment_ref = (
                    f"UPI Intent Demo Ref #{invoice_number[-8:]}"
                )

            else:
                payment_ref = (
                    f"Card Transaction #{invoice_number[-8:]}"
                )

        # Insert payment
        db.execute("""
            INSERT INTO payments (
                bill_id,
                payment_method,
                amount,
                transaction_reference,
                status
            )
            VALUES (%s, %s, %s, %s, 'success');
        """, (
            bill_id,
            payment_method,
            grand_total,
            payment_ref
        ))

        # Update customer statistics
        if customer_id:

            db.execute("""
                UPDATE customers
                SET
                    total_visits = total_visits + 1,
                    total_purchases = total_purchases + %s
                WHERE id = %s;
            """, (
                grand_total,
                customer_id
            ))

        # Customer details
        customer_info = None

        if customer_id:

            db.execute("""
                SELECT id, name, phone, email, address
                FROM customers
                WHERE id = %s;
            """, (customer_id,))

            customer_info = db.fetchone()

        # Store settings
        db.execute("""
            SELECT *
            FROM store_settings
            WHERE id = 1;
        """)

        store_settings = db.fetchone()

    return jsonify({
        'success': True,
        'message': f"Invoice {invoice_number} generated successfully!",
        'invoice': {
            'id': bill_id,
            'invoice_number': invoice_number,
            'created_at': 'Just now',
            'subtotal': subtotal,
            'discount_type': discount_type,
            'discount_amount': discount_amount,
            'tax_amount': total_tax,
            'grand_total': grand_total,
            'payment_method': payment_method,
            'payment_ref': payment_ref,
            'notes': notes,
            'customer': customer_info,
            'items': prepared_items,
            'store': store_settings
        }
    }), 201


# =========================================================
# GET ALL BILLS - TI DB / MYSQL COMPATIBLE
# =========================================================

@billing_bp.route('/bills', methods=['GET'])
@token_required()
def get_bills(current_user):

    search = request.args.get('search', '').strip()
    date_filter = request.args.get('date', '')

    try:
        limit = int(request.args.get('limit', 50))
        limit = max(1, min(limit, 200))
    except (ValueError, TypeError):
        limit = 50

    query = """
        SELECT
            b.*,
            COALESCE(c.name, 'Walk-in Customer') AS customer_name,
            COALESCE(c.phone, '-') AS customer_phone,
            u.full_name AS cashier_name,
            COALESCE(bi.item_count, 0) AS item_count

        FROM bills b

        LEFT JOIN customers c
            ON b.customer_id = c.id

        LEFT JOIN users u
            ON b.cashier_id = u.id

        LEFT JOIN (
            SELECT
                bill_id,
                COUNT(id) AS item_count
            FROM bill_items
            GROUP BY bill_id
        ) bi
            ON b.id = bi.bill_id

        WHERE 1=1
    """

    params = []

    if search:

        query += """
            AND (
                b.invoice_number LIKE %s
                OR c.name LIKE %s
                OR c.phone LIKE %s
            )
        """

        search_value = f"%{search}%"

        params.extend([
            search_value,
            search_value,
            search_value
        ])

    if date_filter:

        query += """
            AND DATE(b.created_at) = %s
        """

        params.append(date_filter)

    query += """
        ORDER BY b.created_at DESC
        LIMIT %s;
    """

    params.append(limit)

    with get_db() as db:

        db.execute(query, params)
        bills = db.fetchall()

    return jsonify({
        'success': True,
        'count': len(bills),
        'bills': bills
    })


# =========================================================
# GET SINGLE BILL DETAILS
# =========================================================

@billing_bp.route('/bills/<invoice_number>', methods=['GET'])
@token_required()
def get_bill_detail(current_user, invoice_number):

    invoice_number = invoice_number.strip()

    with get_db() as db:

        # Fetch bill
        db.execute("""
            SELECT
                b.*,
                COALESCE(c.name, 'Walk-in Customer') AS customer_name,
                COALESCE(c.phone, '-') AS customer_phone,
                COALESCE(c.address, '') AS customer_address,
                u.full_name AS cashier_name

            FROM bills b

            LEFT JOIN customers c
                ON b.customer_id = c.id

            LEFT JOIN users u
                ON b.cashier_id = u.id

            WHERE b.invoice_number = %s;
        """, (invoice_number,))

        bill = db.fetchone()

        if not bill:

            return jsonify({
                'success': False,
                'message': 'Invoice not found.'
            }), 404

        # Fetch bill items
        db.execute("""
            SELECT
                bi.*,
                p.unit

            FROM bill_items bi

            LEFT JOIN products p
                ON bi.product_id = p.id

            WHERE bi.bill_id = %s;
        """, (bill['id'],))

        items = db.fetchall()

        # Fetch payments
        db.execute("""
            SELECT *
            FROM payments
            WHERE bill_id = %s;
        """, (bill['id'],))

        payments = db.fetchall()

        # Fetch store settings
        db.execute("""
            SELECT *
            FROM store_settings
            WHERE id = 1;
        """)

        store_settings = db.fetchone()

    return jsonify({
        'success': True,
        'bill': bill,
        'items': items,
        'payments': payments,
        'store': store_settings
    })
