"""
Скрипт за създаване на Директор ЧР потребител
"""
from sqlalchemy.orm import Session
from database import SessionLocal
from models import User, UserRole
from auth import get_password_hash

def create_hr_director():
    """Създава Директор ЧР потребител"""
    db = SessionLocal()
    
    hr_director_data = {
        "username": "hr.director",
        "email": "hr.director@company.com",
        "full_name": "Директор Човешки Ресурси",
        "password": "dir123",
        "role": UserRole.HR_DIRECTOR,
        "department": "Човешки Ресурси",
        "is_hr_director": True
    }
    
    try:
        # Проверка дали потребителят вече съществува
        existing_user = db.query(User).filter(User.username == hr_director_data["username"]).first()
        if existing_user:
            print(f"⚠️  Потребител {hr_director_data['username']} вече съществува.")
            print(f"   Обновяване на роля и is_hr_director...")
            existing_user.role = UserRole.HR_DIRECTOR
            existing_user.is_hr_director = True
            db.commit()
            print(f"✓ Потребител обновен: {hr_director_data['full_name']}")
        else:
            # Създаване на нов потребител
            user = User(
                username=hr_director_data["username"],
                email=hr_director_data["email"],
                full_name=hr_director_data["full_name"],
                hashed_password=get_password_hash(hr_director_data["password"]),
                role=hr_director_data["role"],
                department=hr_director_data["department"],
                is_hr_director=True,
                is_active=True
            )
            db.add(user)
            db.commit()
            print(f"✓ Създаден потребител: {hr_director_data['full_name']} ({hr_director_data['username']})")
        
        print("\n✓ Директор ЧР е готов!")
        print(f"   Username: {hr_director_data['username']}")
        print(f"   Password: {hr_director_data['password']}")
        
    except Exception as e:
        print(f"❌ Грешка: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    print("Създаване на Директор Човешки Ресурси...\n")
    create_hr_director()
