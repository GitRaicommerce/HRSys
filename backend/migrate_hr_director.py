"""
Скрипт за мигриране - добавяне на is_hr_director поле
"""
import sqlite3
import os

DB_PATH = os.getenv("DATABASE_URL", "sqlite:///./hrsys.db").replace("sqlite:///", "")

def migrate():
    print("Стартиране на миграция за is_hr_director поле...\n")
    
    if not os.path.exists(DB_PATH):
        print(f"❌ База данни не е намерена: {DB_PATH}")
        return
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        # Добавяне на колона is_hr_director
        print("Добавяне на колона 'is_hr_director'...")
        try:
            cursor.execute("ALTER TABLE users ADD COLUMN is_hr_director BOOLEAN DEFAULT 0")
            print("✓ Колона 'is_hr_director' добавена успешно")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower():
                print("⚠️  Колона 'is_hr_director' вече съществува")
            else:
                raise
        
        conn.commit()
        print("\n✓ Миграцията приключи успешно!")
        
    except Exception as e:
        print(f"❌ Грешка при миграция: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    migrate()
