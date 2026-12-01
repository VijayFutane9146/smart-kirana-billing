from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash, generate_password_hash
from backend.database import get_db
from backend.utils.auth_helper import generate_token, token_required

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username = data.get('username', '').strip()
    password = data.get('password', '')

    if not username or not password:
        return jsonify({'success': False, 'message': 'Username and password are required.'}), 400

    with get_db() as db:
        db.execute("SELECT * FROM users WHERE (username = %s OR email = %s) AND is_active = 1;", (username, username))
        user = db.fetchone()

    if not user or not check_password_hash(user['password_hash'], password):
        return jsonify({'success': False, 'message': 'Invalid credentials. Please verify username and password.'}), 401

    token = generate_token(user['id'], user['role'], user['username'])
    
    return jsonify({
        'success': True,
        'message': f"Welcome back, {user['full_name']}!",
        'token': token,
        'user': {
            'id': user['id'],
            'username': user['username'],
            'email': user['email'],
            'full_name': user['full_name'],
            'role': user['role'],
            'phone': user.get('phone')
        }
    })

@auth_bp.route('/me', methods=['GET'])
@token_required()
def me(current_user):
    return jsonify({
        'success': True,
        'user': current_user
    })

@auth_bp.route('/change-password', methods=['POST'])
@token_required()
def change_password(current_user):
    data = request.get_json() or {}
    current_password = data.get('current_password', '')
    new_password = data.get('new_password', '')

    if not current_password or not new_password:
        return jsonify({'success': False, 'message': 'Both current and new passwords are required.'}), 400

    if len(new_password) < 6:
        return jsonify({'success': False, 'message': 'New password must be at least 6 characters long.'}), 400

    with get_db() as db:
        db.execute("SELECT password_hash FROM users WHERE id = %s;", (current_user['id'],))
        user = db.fetchone()
        if not user or not check_password_hash(user['password_hash'], current_password):
            return jsonify({'success': False, 'message': 'Current password does not match.'}), 400

        new_hash = generate_password_hash(new_password)
        db.execute("UPDATE users SET password_hash = %s WHERE id = %s;", (new_hash, current_user['id']))

    return jsonify({'success': True, 'message': 'Password updated successfully!'})
