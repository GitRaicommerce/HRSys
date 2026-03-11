"""
Скрипт за добавяне на HR потребители
"""
from sqlalchemy.orm import Session
from database import SessionLocal, engine
from models import User, UserRole, Base
from auth import get_password_hash

def add_hr_users():
    """Добавя 4-те HR потребителя в базата данни"""
    db = SessionLocal()
    
    hr_users = [
        {
            "username": "p.krasteva",
            "email": "p.krasteva@company.com",
            "full_name": "Полина Кръстева",
            "password": "dir123",
            "role": UserRole.HR,
            "department": "Човешки Ресурси"
        },
        {
            "username": "t.dencheva",
            "email": "t.dencheva@company.com",
            "full_name": "Теодора Денчева",
            "password": "dir123",
            "role": UserRole.HR,
            "department": "Човешки Ресурси"
        },
        {
            "username": "g.penev",
            "email": "g.penev@company.com",
            "full_name": "Георги Пенев",
            "password": "dir123",
            "role": UserRole.HR,
            "department": "Човешки Ресурси"
        },
        {
            "username": "r.stanoeva",
            "email": "r.stanoeva@company.com",
            "full_name": "Радка Станоева",
            "password": "dir123",
            "role": UserRole.HR,
            "department": "Човешки Ресурси"
        }
    ]
    
    try:
        for user_data in hr_users:
            # Проверка дали потребителят вече съществува
            existing_user = db.query(User).filter(User.username == user_data["username"]).first()
            if existing_user:
                print(f"⚠️  Потребител {user_data['username']} вече съществува. Пропускам...")
                continue
            
            # Създаване на нов потребител
            user = User(
                username=user_data["username"],
                email=user_data["email"],
                full_name=user_data["full_name"],
                hashed_password=get_password_hash(user_data["password"]),
                role=user_data["role"],
                department=user_data["department"],
                is_active=True
            )
            db.add(user)
            print(f"✓ Добавен потребител: {user_data['full_name']} ({user_data['username']})")
        
        db.commit()
        print("\n✓ Всички HR потребители са добавени успешно!")
        
    except Exception as e:
        print(f"❌ Грешка: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    print("Добавяне на HR потребители...\n")
    add_hr_users()
