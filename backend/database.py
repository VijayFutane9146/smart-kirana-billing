
import certifi
import os
import re
import sqlite3
import pymysql
import pymysql.cursors
import time
import threading

from dbutils.pooled_db import PooledDB
from contextlib import contextmanager
from backend.config import Config


# Global variable to track active DB engine: 'mysql' or 'sqlite'
DB_ENGINE = 'sqlite'

# Shared MySQL/TiDB connection pool
_MYSQL_POOL = None
_MYSQL_POOL_LOCK = threading.Lock()


def test_mysql_connection():
    """Test if MySQL server is reachable with configured credentials."""
    if Config.USE_SQLITE:
        return False

    try:
        conn = pymysql.connect(
            host=Config.MYSQL_HOST,
            port=Config.MYSQL_PORT,
            user=Config.MYSQL_USER,
            password=Config.MYSQL_PASSWORD,
            connect_timeout=10,
            ssl={"ca": certifi.where()}
        )

        with conn.cursor() as cursor:
            cursor.execute(
                f"CREATE DATABASE IF NOT EXISTS `{Config.MYSQL_DB}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
            )

        conn.close()
        return True

    except Exception as e:
        print(
            f"[Database] MySQL connection test failed ({e}). "
            "Using embedded SQLite mode."
        )
        return False


def get_mysql_pool():
    """Create the MySQL pool once and reuse its connections."""
    global _MYSQL_POOL

    if _MYSQL_POOL is None:
        with _MYSQL_POOL_LOCK:

            # Check again after acquiring the lock
            if _MYSQL_POOL is None:

                print("[Database] Creating MySQL connection pool...")

                _MYSQL_POOL = PooledDB(
                    creator=pymysql,
                    maxconnections=5,
                    mincached=1,
                    maxcached=3,
                    blocking=True,
                    ping=1,
                    host=Config.MYSQL_HOST,
                    port=Config.MYSQL_PORT,
                    user=Config.MYSQL_USER,
                    password=Config.MYSQL_PASSWORD,
                    database=Config.MYSQL_DB,
                    cursorclass=pymysql.cursors.DictCursor,
                    autocommit=False,
                    connect_timeout=10,
                    ssl={"ca": certifi.where()}
                )

                print("[Database] MySQL connection pool ready.")

    return _MYSQL_POOL


def get_connection():
    """Returns a pooled MySQL connection or SQLite connection."""

    if DB_ENGINE == 'mysql':

        try:
            start_time = time.perf_counter()

            conn = get_mysql_pool().connection()

            elapsed = time.perf_counter() - start_time

            print(
                f"[DB TIMING] MySQL pool checkout: {elapsed:.3f} seconds"
            )

            return conn

        except Exception as e:
            # Do not silently switch to SQLite in production.
            # This prevents application data from being split
            # between TiDB and a local SQLite database.
            print(
                f"[Database Error] MySQL pool connection failed: {e}"
            )
            raise RuntimeError(
                "MySQL/TiDB connection failed. "
                "Request stopped to protect database consistency."
            ) from e

    # SQLite connection
    conn = sqlite3.connect(
        str(Config.SQLITE_DB_PATH),
        check_same_thread=False
    )
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")

    return conn


class DBWrapper:
    """Wrapper that normalizes MySQL and SQLite query execution."""

    def __init__(self, conn, engine):
        self.conn = conn
        self.engine = engine
        self.cursor = conn.cursor()

    def execute(self, sql, params=None):
        if params is None:
            params = ()

        if self.engine == 'sqlite':
            converted_sql = re.sub(r'%s', '?', sql)

            converted_sql = re.sub(
                r'\bNOW\(\)',
                'CURRENT_TIMESTAMP',
                converted_sql,
                flags=re.IGNORECASE
            )

            converted_sql = re.sub(
                r'DATE_SUB\(CURRENT_TIMESTAMP,\s*INTERVAL\s*(\d+)\s*DAY\)',
                r"datetime('now', '-\1 day')",
                converted_sql,
                flags=re.IGNORECASE
            )

            converted_sql = re.sub(
                r'DATE_SUB\(CURRENT_TIMESTAMP,\s*INTERVAL\s*(\d+)\s*HOUR\)',
                r"datetime('now', '-\1 hours')",
                converted_sql,
                flags=re.IGNORECASE
            )

            converted_sql = re.sub(
                r'\bCURDATE\(\)',
                "date('now')",
                converted_sql,
                flags=re.IGNORECASE
            )

            self.cursor.execute(converted_sql, params)

        else:
            self.cursor.execute(sql, params)

        return self

    def fetchone(self):
        row = self.cursor.fetchone()

        if row is None:
            return None

        if self.engine == 'sqlite':
            return dict(row)

        return row

    def fetchall(self):
        rows = self.cursor.fetchall()

        if not rows:
            return []

        if self.engine == 'sqlite':
            return [dict(r) for r in rows]

        return rows

    @property
    def lastrowid(self):
        return self.cursor.lastrowid

    @property
    def rowcount(self):
        return self.cursor.rowcount

    def close(self):
        self.cursor.close()


@contextmanager
def get_db():
    """Context manager for database connection and transactions."""

    conn = get_connection()

    print(f"[DEBUG] Active DB Engine: {DB_ENGINE}")
    print(f"[DEBUG] Database connection type: {type(conn).__name__}")

    db_wrapper = None

    try:
        db_wrapper = DBWrapper(conn, DB_ENGINE)

        yield db_wrapper

        conn.commit()

    except Exception:
        conn.rollback()
        raise

    finally:
        if db_wrapper is not None:
            db_wrapper.close()

        # For DBUtils pooled connections, close() returns the
        # connection to the pool instead of physically closing it.
        conn.close()


def init_db():
    """Initializes the database schema and default seed data if not present."""
    global DB_ENGINE

    if test_mysql_connection():
        DB_ENGINE = 'mysql'

        print(
            f"[Database] Active Engine: MySQL "
            f"(`{Config.MYSQL_DB}` on "
            f"{Config.MYSQL_HOST}:{Config.MYSQL_PORT})"
        )

    else:
        DB_ENGINE = 'sqlite'

        print(
            f"[Database] Active Engine: SQLite "
            f"(Local file at: {Config.SQLITE_DB_PATH})"
        )

    # Check if tables exist
    with get_db() as db:

        if DB_ENGINE == 'mysql':
            db.execute("SHOW TABLES LIKE 'products';")
            exists = db.fetchone()

        else:
            db.execute(
                "SELECT name FROM sqlite_master "
                "WHERE type='table' AND name='products';"
            )
            exists = db.fetchone()

    if not exists:
        print("[Database] Initializing tables and seed data...")

        # Do not run seed scripts against an existing production database.
        # Only initialize if the products table does not exist.
        create_schema_and_seed()

    else:
        print("[Database] Schema verified and ready.")


def create_schema_and_seed():
    """Creates tables and populates with seed data."""

    if DB_ENGINE == 'mysql':

        schema_path = Config.BASE_DIR / 'database' / 'schema.sql'
        seed_path = Config.BASE_DIR / 'database' / 'seed_data.sql'

        conn = pymysql.connect(
            host=Config.MYSQL_HOST,
            port=Config.MYSQL_PORT,
            user=Config.MYSQL_USER,
            password=Config.MYSQL_PASSWORD,
            database=Config.MYSQL_DB,
            client_flag=pymysql.constants.CLIENT.MULTI_STATEMENTS,
            ssl={"ca": certifi.where()}
        )

        try:
            with conn.cursor() as cur:

                if schema_path.exists():
                    with open(schema_path, 'r', encoding='utf-8') as f:
                        cur.execute(f.read())

                if seed_path.exists():
                    with open(seed_path, 'r', encoding='utf-8') as f:
                        cur.execute(f.read())

            conn.commit()

            print(
                "[Database] MySQL schema and seed data loaded successfully."
            )

        finally:
            conn.close()

    else:
        create_sqlite_schema()

        from backend.seed import seed_sqlite
        seed_sqlite()


def create_sqlite_schema():
    conn = sqlite3.connect(str(Config.SQLITE_DB_PATH))
    cur = conn.cursor()

    cur.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT DEFAULT 'admin',
        phone TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        icon TEXT DEFAULT 'package',
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        barcode TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        category_id INTEGER,
        purchase_price REAL DEFAULT 0.0,
        selling_price REAL DEFAULT 0.0,
        mrp REAL DEFAULT 0.0,
        stock_quantity INTEGER DEFAULT 0,
        min_stock_alert INTEGER DEFAULT 5,
        unit TEXT DEFAULT 'pcs',
        tax_rate REAL DEFAULT 5.0,
        image_url TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id)
            REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT UNIQUE NOT NULL,
        email TEXT,
        address TEXT,
        total_visits INTEGER DEFAULT 0,
        total_purchases REAL DEFAULT 0.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT UNIQUE NOT NULL,
        customer_id INTEGER,
        cashier_id INTEGER,
        subtotal REAL DEFAULT 0.0,
        discount_type TEXT DEFAULT 'fixed',
        discount_amount REAL DEFAULT 0.0,
        tax_amount REAL DEFAULT 0.0,
        grand_total REAL DEFAULT 0.0,
        payment_status TEXT DEFAULT 'completed',
        payment_method TEXT DEFAULT 'cash',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id)
            REFERENCES customers(id) ON DELETE SET NULL,
        FOREIGN KEY (cashier_id)
            REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS bill_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bill_id INTEGER NOT NULL,
        product_id INTEGER,
        product_name TEXT NOT NULL,
        barcode TEXT NOT NULL,
        unit_price REAL NOT NULL,
        quantity INTEGER NOT NULL,
        tax_rate REAL DEFAULT 0.0,
        tax_amount REAL DEFAULT 0.0,
        total_price REAL NOT NULL,
        FOREIGN KEY (bill_id)
            REFERENCES bills(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id)
            REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bill_id INTEGER NOT NULL,
        payment_method TEXT NOT NULL,
        amount REAL NOT NULL,
        transaction_reference TEXT,
        status TEXT DEFAULT 'success',
        payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (bill_id)
            REFERENCES bills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS inventory_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        change_quantity INTEGER NOT NULL,
        remaining_stock INTEGER NOT NULL,
        reason TEXT NOT NULL,
        reference_id TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id)
            REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS store_settings (
        id INTEGER PRIMARY KEY,
        store_name TEXT DEFAULT 'Apna Smart Kirana',
        tagline TEXT DEFAULT 'Quality Groceries at Wholesale Prices',
        address TEXT DEFAULT 'Shop No. 14-16, Sai Arcade, Station Road, Kalyan West, Mumbai - 421301',
        phone TEXT DEFAULT '+91 98200 12345',
        email TEXT DEFAULT 'contact@apnasmartkirana.com',
        gstin TEXT DEFAULT '27AABCS1429B1Z',
        upi_id TEXT DEFAULT 'smartkirana@upi',
        currency_symbol TEXT DEFAULT '₹',
        tax_enabled INTEGER DEFAULT 1,
        default_tax_rate REAL DEFAULT 5.0,
        low_stock_threshold INTEGER DEFAULT 10,
        receipt_footer TEXT DEFAULT 'Thank you for shopping with us! No returns on opened items. Visit again!',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    conn.commit()
    conn.close()

    print("[Database] SQLite schema verified.")
