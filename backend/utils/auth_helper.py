from functools import wraps
from flask import request, jsonify
from itsdangerous import URLSafeTimedSerializer, SignatureExpired, BadTimeSignature
from backend.config import Config
from backend.database import get_db

serializer = URLSafeTimedSerializer(Config.SECRET_KEY)

def generate_token(user_id, role, username):
    """Generates a secure signed token containing user payload."""
    payload = {
        'user_id': user_id,
        'role': role,
        'username': username
    }
    return serializer.dumps(payload, salt='smart-kirana-auth')

def verify_token(token):
    """Verifies and decodes the token. Returns user payload or None."""
    try:
        data = serializer.loads(token, salt='smart-kirana-auth', max_age=Config.TOKEN_EXPIRATION_SECONDS)
        return data
    except (SignatureExpired, BadTimeSignature, Exception):
        return None

def token_required(allowed_roles=None):
    """Decorator to protect routes with JWT / bearer token auth."""
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            token = None
            auth_header = request.headers.get('Authorization')
            
            if auth_header:
                parts = auth_header.split()
                if len(parts) == 2 and parts[0].lower() == 'bearer':
                    token = parts[1]
                elif len(parts) == 1:
                    token = parts[0]

            if not token:
                # Also allow query param for download endpoints
                token = request.args.get('token')

            if not token:
                return jsonify({'success': False, 'message': 'Authentication token is missing!'}), 401

            payload = verify_token(token)
            if not payload:
                return jsonify({'success': False, 'message': 'Token has expired or is invalid!'}), 401

            # Fetch fresh user details
            with get_db() as db:
                db.execute("SELECT id, username, email, full_name, role, phone, is_active FROM users WHERE id = %s AND is_active = 1;", (payload['user_id'],))
                current_user = db.fetchone()

            if not current_user:
                return jsonify({'success': False, 'message': 'User account not found or deactivated!'}), 401

            if allowed_roles and current_user['role'] not in allowed_roles:
                return jsonify({'success': False, 'message': 'Unauthorized! Insufficient permissions.'}), 403

            return f(current_user, *args, **kwargs)
        return decorated
    return decorator
