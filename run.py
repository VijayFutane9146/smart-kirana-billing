#!/usr/bin/env python3
"""
Smart Kirana Billing System - Startup Script
Run with: python run.py
"""
import sys
import os

# Add project root to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.app import create_app

if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 5050))
    print(f"\n==================================================================")
    print(f"🛒 SMART KIRANA STORE BILLING & INVENTORY MANAGEMENT SYSTEM")
    print(f"==================================================================")
    print(f"🌐 Open in your browser: http://127.0.0.1:{port}")
    print(f"👤 Admin Login:  username: admin    password: admin123")
    print(f"👤 Cashier Login: username: cashier1 password: admin123")
    print(f"📷 Barcode Scanner: Ready (Webcam / USB Scanner / Manual)")
    print(f"💳 Demo Payment: UPI QR & Cash Simulation ready")
    print(f"==================================================================\n")
    app.run(host='0.0.0.0', port=port, debug=True)
