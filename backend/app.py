import os
from pathlib import Path
from flask import Flask, send_from_directory, jsonify, send_file
from flask_cors import CORS
from backend.config import Config
from backend.database import init_db

# Import route blueprints
from backend.routes.auth_routes import auth_bp
from backend.routes.dashboard_routes import dashboard_bp
from backend.routes.product_routes import product_bp
from backend.routes.billing_routes import billing_bp
from backend.routes.inventory_routes import inventory_bp
from backend.routes.customer_routes import customer_bp
from backend.routes.report_routes import report_bp
from backend.routes.settings_routes import settings_bp

def create_app():
    frontend_dir = Config.BASE_DIR / 'frontend'
    static_dir = frontend_dir / 'static'

    app = Flask(
        __name__,
        static_folder=str(static_dir),
        static_url_path='/static'
    )
    app.config.from_object(Config)

    # Enable CORS for API routes
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Initialize Database on app start
    with app.app_context():
        init_db()

    # Register Blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(product_bp)
    app.register_blueprint(billing_bp)
    app.register_blueprint(inventory_bp)
    app.register_blueprint(customer_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(settings_bp)

    # Health check endpoint
    @app.route('/api/health')
    def health():
        return jsonify({
            'status': 'healthy',
            'app': 'Smart Kirana Billing System',
            'version': '1.0.0'
        })

    # Serve Frontend SPA
    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve_frontend(path):
        # If API path not matched, return 404 JSON
        if path.startswith('api/'):
            return jsonify({'success': False, 'message': 'API endpoint not found'}), 404
        
        # Check if requested static file exists in frontend
        requested_file = frontend_dir / path
        if path and requested_file.is_file():
            return send_file(requested_file)
            
        # Otherwise serve index.html for React SPA
        return send_file(frontend_dir / 'index.html')

    return app

if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 5050))
    print(f"\n========================================================")
    print(f"🚀 SMART KIRANA BILLING SYSTEM is running!")
    print(f"🌐 Access Website at: http://127.0.0.1:{port}")
    print(f"🔑 Default Login: admin  /  admin123")
    print(f"========================================================\n")
    app.run(host='0.0.0.0', port=port, debug=True)
