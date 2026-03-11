"""
Import real data from provided Excel file
"""
import pandas as pd
import sys
from sqlalchemy.orm import Session
from database import SessionLocal, engine, Base
from models import User, Employee, Position, UserRole
from auth import get_password_hash
from datetime import datetime

def import_real_data(force=False):
    """Импорт на реални данни от Служители.xlsx"""
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    try:
        # Проверка дали вече има данни
        existing_users = db.query(User).count()
        if existing_users > 0:
            if not force:
                print("⚠️  Базата данни вече съдържа потребители.")
                response = input("Искате ли да изтриете съществуващите данни? (yes/no): ")
                if response.lower() != 'yes':
                    print("Операцията е прекратена.")
                    return
            
            # Изтриване на съществуващи данни
            print("Изтриване на стари данни...")
            db.query(Employee).delete()
            db.query(User).delete()
            db.query(Position).delete()
            db.commit()
        
        print("=" * 60)
        print("📥 ИМПОРТ НА РЕАЛНИ ДАННИ")
        print("=" * 60)
        
        # Четене на Excel файла
        print("\n📊 Четене на Служители.xlsx...")
        df = pd.read_excel('../Служители.xlsx')
        
        print(f"✓ Прочетени {len(df)} реда")
        
        # Извличане на уникални директори и направления
        directors_data = df[['Име на директор', 'Направление']].drop_duplicates()
        
        print(f"\n👔 Намерени {len(directors_data)} директора:")
        for _, row in directors_data.iterrows():
            print(f"  - {row['Име на директор']} ({row['Направление']})")
        
        # Създаване на ЧР потребител
        print("\n💼 Създаване на ЧР администратор...")
        hr_user = User(
            username="hr_admin",
            email="hr@raycommerce.bg",
            full_name="ЧР Администратор",
            hashed_password=get_password_hash("hr123"),
            role=UserRole.HR,
            is_active=True
        )
        db.add(hr_user)
        print("✓ ЧР администратор създаден")
        
        # Създаване на потребители за директорите
        print("\n👥 Създаване на потребители за директорите...")
        director_users = {}
        
        for idx, row in directors_data.iterrows():
            director_name = row['Име на директор']
            department = row['Направление']
            
            # Генериране на username от името
            name_parts = director_name.lower().split()
            username = f"director_{name_parts[0]}_{name_parts[1]}" if len(name_parts) >= 2 else f"director_{name_parts[0]}"
            
            director_user = User(
                username=username,
                email=f"{username}@raycommerce.bg",
                full_name=director_name,
                hashed_password=get_password_hash("dir123"),
                role=UserRole.DIRECTOR,
                department=department,
                is_active=True
            )
            db.add(director_user)
            director_users[director_name] = director_user
            print(f"  ✓ {director_name} - {username}")
        
        db.commit()
        
        # Извличане на уникални направления за създаване на длъжности
        print("\n📋 Създаване на длъжности...")
        departments = df['Направление'].unique()
        
        positions_list = [
            "Директор",
            "Мениджър",
            "Инженер",
            "Техник",
            "Работник",
            "Специалист",
            "Координатор",
            "Оператор",
            "Шофьор"
        ]
        
        for dept in departments:
            for pos_title in positions_list:
                position = Position(
                    title=f"{pos_title} - {dept}",
                    department=dept,
                    is_active=True
                )
                db.add(position)
        
        # Добавяне на общи длъжности
        for pos_title in positions_list:
            position = Position(
                title=pos_title,
                is_active=True
            )
            db.add(position)
        
        db.commit()
        print(f"✓ Създадени длъжности")
        
        # Импорт на служители
        print(f"\n👨‍💼 Импорт на {len(df)} служители...")
        
        imported_count = 0
        for idx, row in df.iterrows():
            employee_name = row['Име на служител']
            director_name = row['Име на директор']
            department = row['Направление']
            
            # Пропускане на дублирани записи (с тирета в края)
            if employee_name.endswith('-'):
                continue
            
            employee = Employee(
                full_name=employee_name,
                department=department,
                position="Служител",  # Ще се актуализира ръчно по-късно
                is_active=True
            )
            db.add(employee)
            imported_count += 1
            
            if (imported_count % 50) == 0:
                print(f"  ... импортирани {imported_count} служители")
        
        db.commit()
        
        print(f"✓ Импортирани {imported_count} служители")
        
        # Статистика
        print("\n" + "=" * 60)
        print("✅ ИМПОРТЪТ Е ЗАВЪРШЕН УСПЕШНО!")
        print("=" * 60)
        print(f"\n📊 Статистика:")
        print(f"  - Потребители: {db.query(User).count()}")
        print(f"  - Директори: {len(directors_data)}")
        print(f"  - Служители: {imported_count}")
        print(f"  - Длъжности: {db.query(Position).count()}")
        print(f"  - Направления: {len(departments)}")
        
        print("\n🔐 Тестови потребители:")
        print("=" * 60)
        print("ЧР: username=hr_admin, password=hr123")
        print("\nДиректори (password=dir123):")
        for director_name, user in director_users.items():
            print(f"  - {user.username} ({director_name})")
        
        print("\n" + "=" * 60)
        print("Директорите:")
        print("=" * 60)
        for director_name in sorted(director_users.keys()):
            dept = df[df['Име на директор'] == director_name]['Направление'].iloc[0]
            count = len(df[df['Име на директор'] == director_name])
            print(f"  {director_name:<30} {dept:<40} ({count} служители)")
        
    except Exception as e:
        print(f"❌ Грешка при импорт: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    force = '--force' in sys.argv or '-f' in sys.argv
    import_real_data(force=force)
