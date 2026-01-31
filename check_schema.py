import psycopg2

conn = psycopg2.connect(dbname='RetailBilling', user='postgres', password='root', host='localhost', port='5432')
cur = conn.cursor()

# Check invoice_items table columns
cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name = 'invoice_items' ORDER BY ordinal_position;")
columns = cur.fetchall()
print('invoice_items table columns:')
for col in columns:
    print(f'  {col[0]}')

cur.close()
conn.close()
