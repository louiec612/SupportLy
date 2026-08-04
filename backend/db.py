from psycopg2 import pool
import psycopg2
import os
from dotenv import load_dotenv
from contextlib import contextmanager

load_dotenv()

db_pool = pool.ThreadedConnectionPool(
    15, 25,
    host=os.getenv("DB_HOST"),
    port=os.getenv("DB_PORT"),
    database=os.getenv("DB_NAME"),
    user=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
)

@contextmanager
def get_db():
    conn = db_pool.getconn()
    try:
        yield conn
    finally: 
        db_pool.putconn(conn)