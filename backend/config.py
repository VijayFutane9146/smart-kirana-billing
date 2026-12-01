import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

class Config:
    BASE_DIR = BASE_DIR
    SECRET_KEY = os.environ.get('SECRET_KEY', 'smart-kirana-super-secret-key-2026')
    
    # MySQL Database Settings
    MYSQL_HOST = os.environ.get('MYSQL_HOST', '127.0.0.1')
    MYSQL_PORT = int(os.environ.get('MYSQL_PORT', 3306))
    MYSQL_USER = os.environ.get('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.environ.get('MYSQL_PASSWORD', '')
    MYSQL_DB = os.environ.get('MYSQL_DB', 'smart_kirana')
    
    # SQLite Fallback File (for zero-config instant run if MySQL service is not yet started)
    DATA_DIR = BASE_DIR / 'data'
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    SQLITE_DB_PATH = DATA_DIR / 'smart_kirana.db'
    
    # Force SQLite override if needed
    USE_SQLITE = os.environ.get('USE_SQLITE', 'false').lower() in ('true', '1', 'yes')
    
    # Token Expiration (in seconds) - 24 hours
    TOKEN_EXPIRATION_SECONDS = 86400
