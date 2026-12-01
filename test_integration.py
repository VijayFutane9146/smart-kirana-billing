import sys
import os

# Add root directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.app import create_app

def run_tests():
    app = create_app()
    client = app.test_client()

    print("=== 1. Testing Homepage Route ===")
    r = client.get('/')
    assert r.status_code == 200, f"Status {r.status_code}"
    assert "Smart Kirana" in r.get_data(as_text=True)
    print("Homepage OK!")

    print("=== 2. Testing Login ===")
    r = client.post('/api/auth/login', json={'username': 'admin', 'password': 'admin123'})
    assert r.status_code == 200, f"Login failed: {r.get_data()}"
    login_data = r.get_json()
    token = login_data['token']
    headers = {'Authorization': f'Bearer {token}'}
    print("Login OK, Token acquired!")

    print("=== 3. Testing Dashboard Stats ===")
    r = client.get('/api/dashboard/stats', headers=headers)
    assert r.status_code == 200
    stats = r.get_json()['stats']
    print("Dashboard Stats:", stats)

    print("=== 4. Testing Product Barcode Lookup ===")
    r = client.get('/api/products/barcode/8901030383701', headers=headers)
    assert r.status_code == 200
    p = r.get_json()['product']
    initial_stock = p['stock_quantity']
    print(f"Found product: {p['name']} (Price: {p['selling_price']}, Stock: {initial_stock})")

    print("=== 5. Testing POS Billing & Checkout ===")
    checkout_payload = {
        'items': [{'product_id': p['id'], 'quantity': 2, 'unit_price': p['selling_price'], 'tax_rate': p['tax_rate']}],
        'customer_id': 1,
        'payment_method': 'upi',
        'discount_type': 'fixed',
        'discount_val': 2.0,
        'payment_ref': 'UPI-TEST-001'
    }
    r = client.post('/api/pos/checkout', json=checkout_payload, headers=headers)
    assert r.status_code == 201, f"Checkout error: {r.get_data()}"
    invoice = r.get_json()['invoice']
    inv_num = invoice['invoice_number']
    print(f"Checkout successful! Generated Invoice: {inv_num}, Total: INR {invoice['grand_total']}")

    print("=== 6. Verifying Inventory Deduction ===")
    r = client.get(f"/api/products/barcode/{p['barcode']}", headers=headers)
    new_stock = r.get_json()['product']['stock_quantity']
    assert new_stock == initial_stock - 2, f"Expected {initial_stock - 2}, got {new_stock}"
    print(f"Stock successfully reduced from {initial_stock} to {new_stock}!")

    print("=== 7. Verifying Inventory Audit Trail ===")
    r = client.get('/api/inventory/history?limit=1', headers=headers)
    hist = r.get_json()['history'][0]
    assert hist['reason'] == 'sale'
    assert hist['reference_id'] == inv_num
    print(f"Inventory audit trail verified: {hist['product_name']} ({hist['change_quantity']}) ref={hist['reference_id']}")

    print("=== 8. Verifying Bill Retrieval for Printing ===")
    r = client.get(f'/api/bills/{inv_num}', headers=headers)
    assert r.status_code == 200
    bill_data = r.get_json()
    assert len(bill_data['items']) == 1
    print("Invoice retrieval OK!")

    print("=== 9. Testing Sales Reports ===")
    r = client.get('/api/reports/sales?period=today', headers=headers)
    assert r.status_code == 200
    rep = r.get_json()
    print("Sales report OK! Today bills:", rep['summary']['total_bills'], "Revenue:", rep['summary']['total_revenue'])

    print("=== 10. Testing Static Files Delivery ===")
    r = client.get('/static/css/custom.css')
    assert r.status_code == 200, "custom.css not served"
    r = client.get('/static/js/api.js')
    assert r.status_code == 200, "api.js not served"
    r = client.get('/static/js/app.js')
    assert r.status_code == 200, "app.js not served"
    print("All static assets successfully served!")

    print("\n>>> ALL 10 INTEGRATION TESTS PASSED 100%! <<<\n")

if __name__ == '__main__':
    run_tests()
