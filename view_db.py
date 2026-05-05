import sqlite3
import pandas as pd

conn = sqlite3.connect("backend/models/refund_history.db")
df = pd.read_sql_query("SELECT * FROM predictions_log", conn)
print(df)
conn.close()