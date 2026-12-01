import datetime
import random
from backend.database import get_db

def generate_invoice_number():
    """Generates a unique invoice number in format INV-YYYYMMDD-XXXX."""
    today_str = datetime.datetime.now().strftime("%Y%m%d")
    prefix = f"INV-{today_str}-"

    with get_db() as db:
        db.execute("SELECT invoice_number FROM bills WHERE invoice_number LIKE %s ORDER BY id DESC LIMIT 1;", (f"{prefix}%",))
        last_bill = db.fetchone()

    if last_bill and last_bill.get('invoice_number'):
        try:
            last_seq = int(last_bill['invoice_number'].split('-')[-1])
            new_seq = str(last_seq + 1).zfill(4)
        except Exception:
            new_seq = str(random.randint(1000, 9999))
    else:
        new_seq = "0001"

    return f"{prefix}{new_seq}"

def format_currency(amount):
    """Formats float/decimal to 2 decimal places."""
    try:
        return round(float(amount), 2)
    except (TypeError, ValueError):
        return 0.00
