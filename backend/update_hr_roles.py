"""
Скрипт за актуализиране на ролите на HR служителите
"""
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import SessionLocal
from models import User, UserRole

def update_hr_roles():
    """Актуализира ролите - само 4-те души да са HR служители"""
    db = SessionLocal()
    
    # Имената на 4-те HR служители
    hr_employees = [
        "Полина Кръстева",
        "Теодора Денчева",
        "Радка Станоева",
        "Георги Пенев"
    ]
    
    try:
        # Вземи всички потребители директно от базата
        result = db.execute(text("SELECT id, username, full_name, role, is_hr_director FROM users"))
        users = result.fetchall()
        
        print("Текущи потребители в базата:\n")
        for user in users:
            print(f"- {user.full_name} ({user.username}) - Роля: {user.role}, HR Директор: {user.is_hr_director}")
        
        print("\n" + "="*60)
        print("Актуализиране на ролите...")
        print("="*60 + "\n")
        
        # Актуализирай всички потребители
        for user in users:
            if user.full_name in hr_employees:
                # Това са HR служителите
                db.execute(
                    text("UPDATE users SET role = :role, is_hr_director = :is_director WHERE id = :id"),
                    {"role": "hr", "is_director": False, "id": user.id}
                )
                print(f"✓ {user.full_name} -> HR служител (може да бъде отговорник)")
            elif user.full_name == "Димитър Петков":
                # Директор ЧР
                db.execute(
                    text("UPDATE users SET role = :role, is_hr_director = :is_director WHERE id = :id"),
                    {"role": "hr_director", "is_director": True, "id": user.id}
                )
                print(f"✓ {user.full_name} -> Директор ЧР (НЕ може да бъде отговорник)")
            else:
                # Останалите са директори на направления
                db.execute(
                    text("UPDATE users SET role = :role, is_hr_director = :is_director WHERE id = :id"),
                    {"role": "director", "is_director": False, "id": user.id}
                )
                print(f"✓ {user.full_name} -> Директор на направление (НЕ може да бъде отговорник)")
        
        db.commit()
        
        print("\n" + "="*60)
        print("Проверка на актуализираните роли:")
        print("="*60 + "\n")
        
        result = db.execute(text("SELECT username, full_name, role, is_hr_director FROM users ORDER BY role, full_name"))
        users = result.fetchall()
        
        for user in users:
            can_assign = "✓ Може да бъде отговорник" if user.role == "hr" and not user.is_hr_director else "✗ НЕ може да бъде отговорник"
            print(f"{user.full_name:25} | {user.role:15} | HR Директор: {user.is_hr_director} | {can_assign}")
        
        print("\n✓ Актуализацията е завършена успешно!")
        
    except Exception as e:
        print(f"❌ Грешка: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    print("Актуализиране на ролите на потребителите...\n")
    update_hr_roles()
