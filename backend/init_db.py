"""
Initialize database with sample data
"""
from sqlalchemy.orm import Session
from database import SessionLocal, engine, Base
from models import User, Employee, Position, UserRole
from auth import get_password_hash
from datetime import datetime, date, timedelta

def init_db():
    """Инициализация на базата данни с примерни данни"""
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    try:
        # Проверка дали вече има потребители
        existing_users = db.query(User).count()
        if existing_users > 0:
            print("Базата данни вече е инициализирана")
            return
        
        # Създаване на потребители
        print("Създаване на потребители...")
        
        # ЧР потребител
        hr_user = User(
            username="hr_admin",
            email="hr@company.com",
            full_name="ЧР Администратор",
            hashed_password=get_password_hash("hr123"),
            role=UserRole.HR,
            is_active=True
        )
        db.add(hr_user)
        
        # Директори
        director1 = User(
            username="director_it",
            email="it.director@company.com",
            full_name="Иван Иванов",
            hashed_password=get_password_hash("dir123"),
            role=UserRole.DIRECTOR,
            department="ИТ",
            is_active=True
        )
        db.add(director1)
        
        director2 = User(
            username="director_sales",
            email="sales.director@company.com",
            full_name="Мария Петрова",
            hashed_password=get_password_hash("dir123"),
            role=UserRole.DIRECTOR,
            department="Продажби",
            is_active=True
        )
        db.add(director2)
        
        director3 = User(
            username="director_finance",
            email="finance.director@company.com",
            full_name="Петър Георгиев",
            hashed_password=get_password_hash("dir123"),
            role=UserRole.DIRECTOR,
            department="Финанси",
            is_active=True
        )
        db.add(director3)
        
        db.commit()
        
        # Създаване на длъжности
        print("Създаване на длъжности...")
        
        positions_data = [
            {"title": "Мениджър", "department": "Управление"},
            {"title": "Разработчик", "department": "ИТ"},
            {"title": "QA специалист", "department": "ИТ"},
            {"title": "Търговски представител", "department": "Продажби"},
            {"title": "Счетоводител", "department": "Финанси"},
            {"title": "ЧР специалист", "department": "ЧР"},
        ]
        
        for pos_data in positions_data:
            position = Position(**pos_data, is_active=True)
            db.add(position)
        
        db.commit()
        
        # Създаване на служители
        print("Създаване на служители...")
        
        employees_data = [
            {
                "full_name": "Георги Димитров",
                "egn": "8901010123",
                "position": "Разработчик",
                "department": "ИТ",
                "level": "Senior",
                "base_salary": 3000,
                "additional_salary": 500,
                "daily_rate": 150,
                "hire_date": date(2020, 1, 15),
                "is_active": True
            },
            {
                "full_name": "Елена Стоянова",
                "egn": "9205050234",
                "position": "QA специалист",
                "department": "ИТ",
                "level": "Mid",
                "base_salary": 2200,
                "additional_salary": 300,
                "daily_rate": 110,
                "hire_date": date(2021, 3, 10),
                "is_active": True
            },
            {
                "full_name": "Стоян Петков",
                "egn": "8712120345",
                "position": "Търговски представител",
                "department": "Продажби",
                "level": "Mid",
                "base_salary": 1800,
                "additional_salary": 400,
                "daily_rate": 100,
                "hire_date": date(2019, 6, 1),
                "is_active": True
            },
            {
                "full_name": "Десислава Николова",
                "egn": "9410100456",
                "position": "Счетоводител",
                "department": "Финанси",
                "level": "Senior",
                "base_salary": 2500,
                "additional_salary": 200,
                "daily_rate": 120,
                "hire_date": date(2018, 9, 15),
                "is_active": True
            },
            {
                "full_name": "Калин Тодоров",
                "egn": "9511110567",
                "position": "Разработчик",
                "department": "ИТ",
                "level": "Junior",
                "base_salary": 1800,
                "additional_salary": 200,
                "daily_rate": 90,
                "hire_date": date.today() - timedelta(days=45),
                "probation_end_date": date.today() + timedelta(days=45),
                "is_active": True
            }
        ]
        
        for emp_data in employees_data:
            employee = Employee(**emp_data)
            db.add(employee)
        
        db.commit()
        
        print("✅ Базата данни е инициализирана успешно!")
        print("\n📝 Тестови потребители:")
        print("ЧР: username=hr_admin, password=hr123")
        print("Директор ИТ: username=director_it, password=dir123")
        print("Директор Продажби: username=director_sales, password=dir123")
        print("Директор Финанси: username=director_finance, password=dir123")
        
    except Exception as e:
        print(f"❌ Грешка при инициализация: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    init_db()
