
from flask import Blueprint, jsonify
from backend.database import get_db
from backend.utils.auth_helper import token_required

dashboard_bp = Blueprint('dashboard', __name__, url_prefix='/api/dashboard')


@dashboard_bp.route('/stats', methods=['GET'])
@token_required()
def get_stats(current_user):
    with get_db() as db:

        # Today's sales & bill count
        if db.engine == 'sqlite':
            db.execute("""
                SELECT
                    COALESCE(SUM(grand_total), 0) as today_sales,
                    COUNT(id) as today_bills
                FROM bills
                WHERE date(created_at) = date('now')
                AND payment_status = 'completed';
            """)
        else:
            db.execute("""
                SELECT
                    COALESCE(SUM(grand_total), 0) as today_sales,
                    COUNT(id) as today_bills
                FROM bills
                WHERE DATE(created_at) = CURDATE()
                AND payment_status = 'completed';
            """)

        today_data = db.fetchone() or {
            'today_sales': 0, 'today_bills': 0
        }

        # All-time revenue & bills
        db.execute("""
            SELECT
                COALESCE(SUM(grand_total), 0) as total_revenue,
                COUNT(id) as total_bills
            FROM bills
            WHERE payment_status = 'completed';
        """)
        all_time_data = db.fetchone() or {
            'total_revenue': 0, 'total_bills': 0
        }

        # Total active products
        db.execute("""
            SELECT COUNT(id) as total_products
            FROM products WHERE is_active = 1;
        """)
        total_products = (db.fetchone() or {}).get('total_products', 0)

        # Total customers
        db.execute("""
            SELECT COUNT(id) as total_customers FROM customers;
        """)
        total_customers = (db.fetchone() or {}).get('total_customers', 0)

        # Low stock count
        db.execute("""
            SELECT COUNT(id) as low_stock_count
            FROM products
            WHERE stock_quantity <= min_stock_alert
            AND is_active = 1;
        """)
        low_stock_count = (db.fetchone() or {}).get('low_stock_count', 0)

        # Estimated gross profit
        db.execute("""
            SELECT
                COALESCE(
                    SUM((bi.unit_price - COALESCE(p.purchase_price, 0))
                    * bi.quantity), 0
                ) as total_profit
            FROM bill_items bi
            JOIN bills b ON bi.bill_id = b.id
            LEFT JOIN products p ON bi.product_id = p.id
            WHERE b.payment_status = 'completed';
        """)
        total_profit = (db.fetchone() or {}).get('total_profit', 0)

    return jsonify({
        'success': True,
        'stats': {
            'today_sales': round(float(today_data['today_sales']), 2),
            'today_bills': int(today_data['today_bills']),
            'total_revenue': round(float(all_time_data['total_revenue']), 2),
            'total_bills': int(all_time_data['total_bills']),
            'total_products': int(total_products),
            'total_customers': int(total_customers),
            'low_stock_count': int(low_stock_count),
            'total_profit': round(float(total_profit), 2)
        }
    })


@dashboard_bp.route('/charts', methods=['GET'])
@token_required()
def get_charts(current_user):
    with get_db() as db:

        # Last 7 days sales
        if db.engine == 'sqlite':
            db.execute("""
                SELECT
                    date(created_at) as sale_date,
                    COALESCE(SUM(grand_total), 0) as total_amount,
                    COUNT(id) as bill_count
                FROM bills
                WHERE created_at >= datetime('now', '-7 days')
                AND payment_status = 'completed'
                GROUP BY date(created_at)
                ORDER BY date(created_at) ASC;
            """)
        else:
            db.execute("""
                SELECT
                    DATE_FORMAT(created_at, '%%Y-%%m-%%d') as sale_date,
                    COALESCE(SUM(grand_total), 0) as total_amount,
                    COUNT(id) as bill_count
                FROM bills
                WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                AND payment_status = 'completed'
                GROUP BY DATE_FORMAT(created_at, '%%Y-%%m-%%d')
                ORDER BY DATE(created_at) ASC;
            """)

        daily_sales = db.fetchall()

        # Monthly sales trend (last 6 months)
        if db.engine == 'sqlite':
            db.execute("""
                SELECT
                    strftime('%Y-%m', created_at) as month_year,
                    COALESCE(SUM(grand_total), 0) as total_amount,
                    COUNT(id) as bill_count
                FROM bills
                WHERE payment_status = 'completed'
                GROUP BY strftime('%Y-%m', created_at)
                ORDER BY month_year DESC
                LIMIT 6;
            """)
        else:
            db.execute("""
                SELECT
                    DATE_FORMAT(created_at, '%%Y-%%m') as month_year,
                    COALESCE(SUM(grand_total), 0) as total_amount,
                    COUNT(id) as bill_count
                FROM bills
                WHERE payment_status = 'completed'
                GROUP BY DATE_FORMAT(created_at, '%%Y-%%m')
                ORDER BY month_year DESC
                LIMIT 6;
            """)

        monthly_sales = db.fetchall()
        monthly_sales.reverse()

        # Category sales distribution
        db.execute("""
            SELECT
                COALESCE(c.name, 'Uncategorized') as category_name,
                COALESCE(SUM(bi.total_price), 0) as category_total
            FROM bill_items bi
            JOIN bills b ON bi.bill_id = b.id
            LEFT JOIN products p ON bi.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE b.payment_status = 'completed'
            GROUP BY c.name
            ORDER BY category_total DESC
            LIMIT 5;
        """)

        category_sales = db.fetchall()

    return jsonify({
        'success': True,
        'daily_sales': daily_sales,
        'monthly_sales': monthly_sales,
        'category_sales': category_sales
    })


@dashboard_bp.route('/recent-bills', methods=['GET'])
@token_required()
def get_recent_bills(current_user):
    with get_db() as db:

        # Count bill items separately to avoid GROUP BY errors
        db.execute("""
            SELECT
                b.id,
                b.invoice_number,
                b.grand_total,
                b.payment_status,
                b.payment_method,
                b.created_at,
                COALESCE(c.name, 'Walk-in Customer') as customer_name,
                COALESCE(c.phone, '-') as customer_phone,
                COALESCE(bi.total_items, 0) as total_items
            FROM bills b
            LEFT JOIN customers c ON b.customer_id = c.id
            LEFT JOIN (
                SELECT bill_id, COUNT(id) as total_items
                FROM bill_items
                GROUP BY bill_id
            ) bi ON b.id = bi.bill_id
            ORDER BY b.created_at DESC
            LIMIT 8;
        """)

        recent_bills = db.fetchall()

    return jsonify({
        'success': True,
        'recent_bills': recent_bills
    })


@dashboard_bp.route('/low-stock', methods=['GET'])
@token_required()
def get_low_stock(current_user):
    with get_db() as db:

        db.execute("""
            SELECT
                p.id,
                p.barcode,
                p.name,
                p.stock_quantity,
                p.min_stock_alert,
                p.unit,
                p.selling_price,
                COALESCE(c.name, 'General') as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.stock_quantity <= p.min_stock_alert
            AND p.is_active = 1
            ORDER BY p.stock_quantity ASC
            LIMIT 10;
        """)

        low_stock_products = db.fetchall()

    return jsonify({
        'success': True,
        'low_stock_products': low_stock_products
    })
