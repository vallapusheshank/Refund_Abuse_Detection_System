import sqlite3

conn = sqlite3.connect("backend/models/refund_history.db")
cursor = conn.cursor()

cursor.execute("ALTER TABLE predictions_log ADD COLUMN admin_status TEXT DEFAULT 'pending'")
cursor.execute("ALTER TABLE predictions_log ADD COLUMN admin_note TEXT DEFAULT ''")
cursor.execute("ALTER TABLE predictions_log ADD COLUMN admin_updated_utc TEXT DEFAULT ''")

conn.commit()
conn.close()

print("✅ Admin columns added successfully")