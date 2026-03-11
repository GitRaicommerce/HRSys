"""
Скрипт за мигриране на базата данни - добавя assigned_to и deadline полета
"""
import sqlite3
import os

DB_PATH = os.getenv("DATABASE_URL", "sqlite:///./hrsys.db").replace("sqlite:///", "")

def migrate_database():
    """Добавя нови колони към requests таблицата"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        # Проверка дали колоните вече съществуват
        cursor.execute("PRAGMA table_info(requests)")
        columns = [col[1] for col in cursor.fetchall()]
        
        if 'assigned_to' not in columns:
            print("Добавяне на колона 'assigned_to'...")
            cursor.execute("ALTER TABLE requests ADD COLUMN assigned_to INTEGER")
            print("✓ Колона 'assigned_to' добавена успешно")
        else:
            print("⚠️  Колона 'assigned_to' вече съществува")
        
        if 'deadline' not in columns:
            print("Добавяне на колона 'deadline'...")
            cursor.execute("ALTER TABLE requests ADD COLUMN deadline DATE")
            print("✓ Колона 'deadline' добавена успешно")
        else:
            print("⚠️  Колона 'deadline' вече съществува")
        
        conn.commit()
        print("\n✓ Миграцията приключи успешно!")
        
    except Exception as e:
        print(f"❌ Грешка при миграция: {e}")
        conn.rollback()
    finally:
        conn.close()


if __name__ == "__main__":
    print("Стартиране на миграция на базата данни...\n")
    migrate_database()
