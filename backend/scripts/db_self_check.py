import os
import socket
import sys
from pathlib import Path

import pymysql
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL, make_url
from sqlalchemy.exc import OperationalError


BACKEND_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = BACKEND_ROOT / "data"


def resolve_database_url() -> str:
    load_dotenv(BACKEND_ROOT / ".env", override=True)

    raw_database_url = os.getenv("DATABASE_URL")
    if raw_database_url:
        return raw_database_url

    db_user = os.getenv("DB_USER")
    db_password = os.getenv("DB_PASSWORD")
    db_host = os.getenv("DB_HOST")
    db_port = os.getenv("DB_PORT")
    db_name = os.getenv("DB_NAME")

    if not all([db_user, db_password, db_host, db_port, db_name]):
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        sqlite_path = (DATA_DIR / "travel_planning_assistant.db").resolve().as_posix()
        return f"sqlite:///{sqlite_path}"

    return URL.create(
        "mysql+pymysql",
        username=db_user,
        password=db_password,
        host=db_host,
        port=int(db_port),
        database=db_name,
        query={"charset": "utf8mb4"},
    ).render_as_string(hide_password=False)


def print_header(title: str) -> None:
    print(f"\n=== {title} ===")


def check_tcp(host: str, port: int) -> bool:
    print_header("TCP Port Check")
    try:
        with socket.create_connection((host, port), timeout=3):
            print(f"[OK] {host}:{port} is reachable")
            return True
    except OSError as error:
        print(f"[FAIL] Cannot reach {host}:{port}: {error}")
        print("Hint: confirm MySQL service is running and DB_PORT is correct.")
        return False


def check_mysql_with_pymysql(url) -> bool:
    print_header("PyMySQL Auth Check")
    try:
        conn = pymysql.connect(
            host=url.host or "127.0.0.1",
            port=url.port or 3306,
            user=url.username,
            password=url.password,
            database=url.database,
            charset=(url.query.get("charset") if isinstance(url.query, dict) else "utf8mb4") or "utf8mb4",
            connect_timeout=5,
        )
        with conn.cursor() as cur:
            cur.execute("SELECT CURRENT_USER(), DATABASE(), VERSION()")
            current_user, database, version = cur.fetchone()
        conn.close()
        print(f"[OK] Login success as {current_user}, database={database}, mysql={version}")
        return True
    except pymysql.err.OperationalError as error:
        code = error.args[0] if error.args else None
        print(f"[FAIL] PyMySQL OperationalError: {error}")
        if code == 1045:
            print("Hint: username/password is incorrect OR user has no permission from this host.")
            print("Hint: in MySQL, grant access for this host, e.g. user@'localhost' or user@'%'.")
        elif code == 1049:
            print("Hint: target database does not exist; create DB_NAME first.")
        elif code in (2003, 2005):
            print("Hint: host/port is invalid or MySQL is not listening on this address.")
        return False
    except Exception as error:
        print(f"[FAIL] PyMySQL error: {error}")
        if "cryptography" in str(error).lower():
            print("Hint: run `pip install cryptography` in your virtual environment.")
        return False


def check_sqlalchemy(url_string: str) -> bool:
    print_header("SQLAlchemy Engine Check")
    try:
        engine_kwargs = {"pool_pre_ping": True}
        if url_string.startswith("sqlite"):
            engine_kwargs["connect_args"] = {"check_same_thread": False}
        engine = create_engine(url_string, **engine_kwargs)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        print("[OK] SQLAlchemy can connect and execute a test query")
        return True
    except OperationalError as error:
        print(f"[FAIL] SQLAlchemy OperationalError: {error}")
        return False
    except Exception as error:
        print(f"[FAIL] SQLAlchemy error: {error}")
        return False


def main() -> int:
    print("Travel Planning Assistant - Database Self Check")
    print(f"Backend root: {BACKEND_ROOT}")

    url_string = resolve_database_url()
    url = make_url(url_string)

    print_header("Resolved Configuration")
    print(f"Driver: {url.drivername}")
    print(f"Host: {url.host}")
    print(f"Port: {url.port}")
    print(f"Database: {url.database}")
    print(f"Username: {url.username}")
    print(f"URL (password hidden): {url.render_as_string(hide_password=True)}")

    if url.drivername.startswith("sqlite"):
        sqlite_ok = check_sqlalchemy(url_string)
        if sqlite_ok:
            print("\n[PASS] Database self check passed (SQLite mode).")
            return 0
        print("\n[FAIL] Database self check failed.")
        return 1

    if "pymysql" not in url.drivername:
        print(f"\n[FAIL] Unsupported driver for this checker: {url.drivername}")
        return 1

    tcp_ok = check_tcp(url.host or "127.0.0.1", url.port or 3306)
    mysql_ok = check_mysql_with_pymysql(url)
    sa_ok = check_sqlalchemy(url_string)

    if tcp_ok and mysql_ok and sa_ok:
        print("\n[PASS] Database self check passed.")
        return 0

    print("\n[FAIL] Database self check failed.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
