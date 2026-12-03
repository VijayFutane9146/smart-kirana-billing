
import time

from flask import Blueprint, jsonify
from backend.database import get_db
from backend.utils.auth_helper import token_required


dashboard_bp = Blueprint(
    'dashboard',
    __name__,
    url_prefix='/api/dashboard'
)


def timed_fetchone(db, label, sql):
    """Execute a query, fetch one row and log its duration."""
    start = time.perf_counter()

    db.execute(sql)
    result = db.fetchone()

    elapsed = time.perf_counter() - start

    print(
        f"[SQL TIMING] {label}: {elapsed:.3f} seconds"
    )

    return result


def timed_fetchall(db, label, sql):
    """Execute a query, fetch all rows and log its duration."""
    start = time.perf_counter()

    db.execute(sql)
    result = db.fetchall()

    elapsed = time.perf_counter() - start

    print(
        f"[SQL TIMING] {label}: {elapsed:.3f} seconds "
        f"({len(result)} rows)"
    )

    return result


@dashboard_bp.route('/stats', methods=['GET'])
@token_required()
def get_stats(current_user):

    with get_db() as db:

        # Today's sales and bill count
        if db.engine == 'sqlite':
            today_sql = """
                SELECT
                    COALESCE(SUM(grand_total), 0) AS today_sales,
                    COUNT(id) AS today_bills
                FROM bills
                WHERE date(created_at) = date('now')
                AND payment_status = 'completed';
            """
        else:
            today_sql = """
                SELECT
                    COALESCE(SUM(grand_total), 0) AS today_sales,
                    COUNT(id) AS today_bills
                FROM bills
                WHERE DATE(created_at) = CURDATE()
                AND payment_status = 'completed';
            """

        today_data = timed_fetchone(
            db, "stats_today_sales", today_sql
        ) or {
            'today_sales': 0,
            'today_bills': 0
        }

        # All-time revenue and bills
        all_time_data = timed_fetchone(
            db,
            "stats_all_time",
            """
            SELECT
                COALESCE(SUM(grand_total), 0) AS total_revenue,
                COUNT(id) AS total_bills
            FROM bills
            WHERE payment_status = 'completed';
            """
        ) or {
            'total_revenue': 0,
            'total_bills': 0
        }

        # Total active products
        product_data = timed_fetchone(
            db,
            "stats_total_products",
            """
            SELECT COUNT(id) AS total_products
            FROM products
            WHERE is_active = 1;
            """
        ) or {}

        total_products = product_data.get('total_products', 0)

        # Total customers
        customer_data = timed_fetchone(
            db,
            "stats_total_customers",
            """
            SELECT COUNT(id) AS total_customers
            FROM customers;
            """
        ) or {}

        total_customers = customer_data.get('total_customers', 0)

        # Low stock count
        low_stock_data = timed_fetchone(
            db,
            "stats_low_stock_count",
            """
            SELECT COUNT(id) AS low_stock_count
            FROM products
            WHERE stock_quantity <= min_stock_alert
            AND is_active = 1;
            """
        ) or {}

        low_stock_count = low_stock_data.get('low_stock_count', 0)

        # Estimated gross profit
        profit_data = timed_fetchone(
            db,
            "stats_total_profit",
            """
            SELECT
                COALESCE(
                    SUM(
                        (bi.unit_price - COALESCE(p.purchase_price, 0))
                        * bi.quantity
                    ), 0
                ) AS total_profit
            FROM bill_items bi
            JOIN bills b ON bi.bill_id = b.id
            LEFT JOIN products p ON bi.product_id = p.id
            WHERE b.payment_status = 'completed';
            """
        ) or {}

        total_profit = profit_data.get('total_profit', 0)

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
            daily_sql = """
                SELECT
                    date(created_at) AS sale_date,
                    COALESCE(SUM(grand_total), 0) AS total_amount,
                    COUNT(id) AS bill_count
                FROM bills
                WHERE created_at >= datetime('now', '-7 days')
                AND payment_status = 'completed'
                GROUP BY date(created_at)
                ORDER BY sale_date ASC;
            """
        else:
            daily_sql = """
                SELECT
                    DATE_FORMAT(created_at, '%%Y-%%m-%%d') AS sale_date,
                    COALESCE(SUM(grand_total), 0) AS total_amount,
                    COUNT(id) AS bill_count
                FROM bills
                WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                AND payment_status = 'completed'
                GROUP BY DATE_FORMAT(created_at, '%%Y-%%m-%%d')
                ORDER BY sale_date ASC;
            """

        daily_sales = timed_fetchall(
            db, "charts_daily_sales", daily_sql
        )

        # Monthly sales trend
        if db.engine == 'sqlite':
            monthly_sql = """
                SELECT
                    strftime('%Y-%m', created_at) AS month_year,
                    COALESCE(SUM(grand_total), 0) AS total_amount,
                    COUNT(id) AS bill_count
                FROM bills
                WHERE payment_status = 'completed'
                GROUP BY strftime('%Y-%m', created_at)
                ORDER BY month_year DESC
                LIMIT 6;
            """
        else:
            monthly_sql = """
                SELECT
                    DATE_FORMAT(created_at, '%%Y-%%m') AS month_year,
                    COALESCE(SUM(grand_total), 0) AS total_amount,
                    COUNT(id) AS bill_count
                FROM bills
                WHERE payment_status = 'completed'
                GROUP BY DATE_FORMAT(created_at, '%%Y-%%m')
                ORDER BY month_year DESC
                LIMIT 6;
            """

        monthly_sales = timed_fetchall(
            db, "charts_monthly_sales", monthly_sql
        )

        monthly_sales.reverse()

        # Category sales distribution
        category_sales = timed_fetchall(
            db,
            "charts_category_sales",
            """
            SELECT
                COALESCE(c.name, 'Uncategorized') AS category_name,
                COALESCE(SUM(bi.total_price), 0) AS category_total
            FROM bill_items bi
            JOIN bills b ON bi.bill_id = b.id
            LEFT JOIN products p ON bi.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE b.payment_status = 'completed'
            GROUP BY c.name
            ORDER BY category_total DESC
            LIMIT 5;
            """
        )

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

        recent_bills = timed_fetchall(
            db,
            "recent_bills",
            """
            SELECT
                b.id,
                b.invoice_number,
                b.grand_total,
                b.payment_status,
                b.payment_method,
                b.created_at,
                COALESCE(c.name, 'Walk-in Customer') AS customer_name,
                COALESCE(c.phone, '-') AS customer_phone,
                COALESCE(bi.total_items, 0) AS total_items
            FROM bills b
            LEFT JOIN customers c ON b.customer_id = c.id
            LEFT JOIN (
                SELECT bill_id, COUNT(id) AS total_items
                FROM bill_items
                GROUP BY bill_id
            ) bi ON b.id = bi.bill_id
            ORDER BY b.created_at DESC
            LIMIT 8;
            """
        )

    return jsonify({
        'success': True,
        'recent_bills': recent_bills
    })


@dashboard_bp.route('/low-stock', methods=['GET'])
@token_required()
def get_low_stock(current_user):

    with get_db() as db:

        low_stock_products = timed_fetchall(
            db,
            "low_stock",
            """
            SELECT
                p.id,
                p.barcode,
                p.name,
                p.stock_quantity,
                p.min_stock_alert,
                p.unit,
                p.selling_price,
                COALESCE(c.name, 'General') AS category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.stock_quantity <= p.min_stock_alert
            AND p.is_active = 1
            ORDER BY p.stock_quantity ASC
            LIMIT 10;
            """
        )

    return jsonify({
        'success': True,
        'low_stock_products': low_stock_products
    })
