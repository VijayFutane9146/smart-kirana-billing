
import io
import csv
from flask import Blueprint, request, jsonify, Response
from backend.database import get_db
from backend.utils.auth_helper import token_required

report_bp = Blueprint('reports', __name__, url_prefix='/api/reports')


@report_bp.route('/sales', methods=['GET'])
@token_required()
def get_sales_report(current_user):
    period = request.args.get('period', 'this_month')
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')

    date_condition = "1=1"
    params = []

    # MySQL / TiDB date filters
    if period == 'today':
        date_condition = "DATE(b.created_at) = CURDATE()"

    elif period == 'yesterday':
        date_condition = "DATE(b.created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)"

    elif period == 'this_week':
        date_condition = "b.created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)"

    elif period == 'this_month':
        date_condition = "b.created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)"

    elif period == 'custom' and start_date and end_date:
        date_condition = "DATE(b.created_at) BETWEEN %s AND %s"
        params.extend([start_date, end_date])

    with get_db() as db:

        # SQLite date filters
        if db.engine == 'sqlite':
            if period == 'today':
                date_condition = "date(b.created_at) = date('now')"

            elif period == 'yesterday':
                date_condition = "date(b.created_at) = date('now', '-1 day')"

            elif period == 'this_week':
                date_condition = "b.created_at >= datetime('now', '-7 days')"

            elif period == 'this_month':
                date_condition = "b.created_at >= datetime('now', '-30 days')"

            elif period == 'custom' and start_date and end_date:
                date_condition = "date(b.created_at) BETWEEN %s AND %s"

        # --------------------------------
        # 1. Summary KPIs
        # --------------------------------
        summary_query = f"""
            SELECT
                COUNT(b.id) AS total_bills,
                COALESCE(SUM(b.subtotal), 0) AS total_subtotal,
                COALESCE(SUM(b.discount_amount), 0) AS total_discount,
                COALESCE(SUM(b.tax_amount), 0) AS total_tax,
                COALESCE(SUM(b.grand_total), 0) AS total_revenue,
                COALESCE(AVG(b.grand_total), 0) AS avg_order_value
            FROM bills b
            WHERE {date_condition}
            AND b.payment_status = 'completed'
        """

        db.execute(summary_query, params)
        summary = db.fetchone() or {}

        # --------------------------------
        # 2. Estimated Gross Profit
        # --------------------------------
        profit_query = f"""
            SELECT
                COALESCE(
                    SUM(
                        (bi.unit_price - COALESCE(p.purchase_price, 0))
                        * bi.quantity
                    ), 0
                ) AS estimated_profit
            FROM bill_items bi
            JOIN bills b ON bi.bill_id = b.id
            LEFT JOIN products p ON bi.product_id = p.id
            WHERE {date_condition}
            AND b.payment_status = 'completed'
        """

        db.execute(profit_query, params)
        profit_data = db.fetchone() or {}

        estimated_profit = profit_data.get('estimated_profit', 0.0)

        # --------------------------------
        # 3. Payment Mode Breakdown
        # --------------------------------
        pay_query = f"""
            SELECT
                b.payment_method,
                COUNT(b.id) AS count,
                COALESCE(SUM(b.grand_total), 0) AS total
            FROM bills b
            WHERE {date_condition}
            AND b.payment_status = 'completed'
            GROUP BY b.payment_method
        """

        db.execute(pay_query, params)
        payment_modes = db.fetchall()

        # --------------------------------
        # 4. Top 10 Selling Products
        # --------------------------------
        top_prod_query = f"""
            SELECT
                bi.product_name,
                bi.barcode,
                SUM(bi.quantity) AS total_qty,
                SUM(bi.total_price) AS total_sales
            FROM bill_items bi
            JOIN bills b ON bi.bill_id = b.id
            WHERE {date_condition}
            AND b.payment_status = 'completed'
            GROUP BY bi.product_name, bi.barcode
            ORDER BY total_qty DESC
            LIMIT 10
        """

        db.execute(top_prod_query, params)
        top_products = db.fetchall()

        # --------------------------------
        # 5. Daily Revenue Timeline
        # --------------------------------
        if db.engine == 'sqlite':
            time_query = f"""
                SELECT
                    date(b.created_at) AS sale_date,
                    COALESCE(SUM(b.grand_total), 0) AS daily_revenue,
                    COUNT(b.id) AS daily_bills
                FROM bills b
                WHERE {date_condition}
                AND b.payment_status = 'completed'
                GROUP BY date(b.created_at)
                ORDER BY sale_date ASC
            """

        else:
            time_query = f"""
                SELECT
                    DATE_FORMAT(b.created_at, '%%Y-%%m-%%d') AS sale_date,
                    COALESCE(SUM(b.grand_total), 0) AS daily_revenue,
                    COUNT(b.id) AS daily_bills
                FROM bills b
                WHERE {date_condition}
                AND b.payment_status = 'completed'
                GROUP BY DATE(b.created_at)
                ORDER BY sale_date ASC
            """

        db.execute(time_query, params)
        timeline = db.fetchall()

    # --------------------------------
    # 6. JSON Response
    # --------------------------------
    return jsonify({
        'success': True,
        'period': period,

        'summary': {
            'total_bills': int(summary.get('total_bills', 0)),
            'total_subtotal': round(float(summary.get('total_subtotal', 0)), 2),
            'total_discount': round(float(summary.get('total_discount', 0)), 2),
            'total_tax': round(float(summary.get('total_tax', 0)), 2),
            'total_revenue': round(float(summary.get('total_revenue', 0)), 2),
            'avg_order_value': round(float(summary.get('avg_order_value', 0)), 2),
            'estimated_profit': round(float(estimated_profit), 2)
        },

        'payment_modes': payment_modes,
        'top_products': top_products,
        'timeline': timeline
    })


# --------------------------------
# CSV EXPORT
# --------------------------------
@report_bp.route('/export-csv', methods=['GET'])
@token_required()
def export_csv(current_user):

    export_type = request.args.get('type', 'sales')

    si = io.StringIO()
    cw = csv.writer(si)

    with get_db() as db:

        if export_type == 'inventory':

            cw.writerow([
                'ID', 'Barcode', 'Product Name', 'Category',
                'Purchase Price (INR)', 'Selling Price (INR)',
                'MRP', 'Current Stock', 'Min Alert',
                'Unit', 'Tax Rate %'
            ])

            db.execute("""
                SELECT
                    p.id,
                    p.barcode,
                    p.name,
                    COALESCE(c.name, 'Uncategorized'),
                    p.purchase_price,
                    p.selling_price,
                    p.mrp,
                    p.stock_quantity,
                    p.min_stock_alert,
                    p.unit,
                    p.tax_rate
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE p.is_active = 1
                ORDER BY p.name ASC
            """)

            for r in db.fetchall():
                cw.writerow(list(r.values()))

            filename = "kirana_inventory_export.csv"

        else:

            cw.writerow([
                'Invoice #', 'Date & Time', 'Customer', 'Phone',
                'Payment Mode', 'Subtotal', 'Discount', 'Tax',
                'Grand Total', 'Status'
            ])

            db.execute("""
                SELECT
                    b.invoice_number,
                    b.created_at,
                    COALESCE(c.name, 'Walk-in'),
                    COALESCE(c.phone, '-'),
                    b.payment_method,
                    b.subtotal,
                    b.discount_amount,
                    b.tax_amount,
                    b.grand_total,
                    b.payment_status
                FROM bills b
                LEFT JOIN customers c ON b.customer_id = c.id
                ORDER BY b.created_at DESC
            """)

            for r in db.fetchall():
                cw.writerow(list(r.values()))

            filename = "kirana_sales_report.csv"

    output = si.getvalue()

    return Response(
        output,
        mimetype="text/csv",
        headers={
            "Content-Disposition": f"attachment;filename={filename}"
        }
    )
