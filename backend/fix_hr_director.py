"""
Скрипт за актуализация на hr.director потребител
"""
import sqlite3

DB_PATH = "hrsys.db"

def fix_hr_director():
    """Актуализира hr.director потребителя"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        # Проверка какви са текущите данни
        cursor.execute("""
            SELECT id, username, full_name, role, is_hr_director 
            FROM users 
            WHERE username = 'hr.director'
        """)
        result = cursor.fetchone()
        
        if result:
            print(f"Намерен потребител: {result}")
            print(f"  ID: {result[0]}")
            print(f"  Username: {result[1]}")
            print(f"  Full name: {result[2]}")
            print(f"  Role: {result[3]}")
            print(f"  is_hr_director: {result[4]}")
            print()
            
            # Актуализация
            cursor.execute("""
                UPDATE users 
                SET role = 'hr_director', is_hr_director = 1
                WHERE username = 'hr.director'
            """)
            conn.commit()
            print("✓ Потребителят е актуализиран:")
            print("  - role = 'hr_director'")
            print("  - is_hr_director = True")
        else:
            print("❌ Потребител hr.director не е намерен в базата данни")
        
        # Проверка на всички HR потребители
        print("\nВсички HR потребители:")
        cursor.execute("""
            SELECT username, full_name, role, is_hr_director 
            FROM users 
            WHERE role IN ('hr', 'hr_director')
            ORDER BY is_hr_director DESC, username
        """)
        for row in cursor.fetchall():
            director_flag = " [ДИРЕКТОР - НЕ може да е отговорник]" if row[3] else ""
            print(f"  {row[0]:15} {row[1]:30} role={row[2]:12} is_hr_director={row[3]}{director_flag}")
        
    except Exception as e:
        print(f"❌ Грешка: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    print("Поправяне на hr.director потребител...\n")
    fix_hr_director()
