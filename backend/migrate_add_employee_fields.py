#!/usr/bin/env python3
"""
Migration script to add new employee fields:
- daily_rate_province
- daily_rate_sofia  
- dtb_allowance
"""
import sqlite3
import sys

def migrate():
    """Add new columns to employees table"""
    try:
        conn = sqlite3.connect('hrsys.db')
        cursor = conn.cursor()
        
        # Check if columns already exist
        cursor.execute("PRAGMA table_info(employees)")
        columns = [col[1] for col in cursor.fetchall()]
        
        # Add daily_rate_province if it doesn't exist
        if 'daily_rate_province' not in columns:
            print("Adding column: daily_rate_province")
            cursor.execute("""
                ALTER TABLE employees 
                ADD COLUMN daily_rate_province FLOAT DEFAULT 0
            """)
        else:
            print("Column daily_rate_province already exists")
        
        # Add daily_rate_sofia if it doesn't exist
        if 'daily_rate_sofia' not in columns:
            print("Adding column: daily_rate_sofia")
            cursor.execute("""
                ALTER TABLE employees 
                ADD COLUMN daily_rate_sofia FLOAT DEFAULT 0
            """)
        else:
            print("Column daily_rate_sofia already exists")
        
        # Add dtb_allowance if it doesn't exist
        if 'dtb_allowance' not in columns:
            print("Adding column: dtb_allowance")
            cursor.execute("""
                ALTER TABLE employees 
                ADD COLUMN dtb_allowance FLOAT DEFAULT 0
            """)
        else:
            print("Column dtb_allowance already exists")
        
        conn.commit()
        print("\n✓ Migration completed successfully!")
        
    except Exception as e:
        print(f"\n✗ Migration failed: {e}", file=sys.stderr)
        sys.exit(1)
    finally:
        conn.close()

if __name__ == "__main__":
    migrate()
