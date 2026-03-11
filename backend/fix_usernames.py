"""
Fix director usernames to use format: first_letter.lastname
Example: Георги Генов -> g.genov
"""
from database import SessionLocal
from models import User, UserRole

# Cyrillic to Latin transliteration
CYRILLIC_TO_LATIN = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ж': 'zh', 'з': 'z',
    'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p',
    'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch',
    'ш': 'sh', 'щ': 'sht', 'ъ': 'a', 'ь': 'y', 'ю': 'yu', 'я': 'ya',
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ж': 'Zh', 'З': 'Z',
    'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O', 'П': 'P',
    'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'H', 'Ц': 'Ts', 'Ч': 'Ch',
    'Ш': 'Sh', 'Щ': 'Sht', 'Ъ': 'A', 'Ь': 'Y', 'Ю': 'Yu', 'Я': 'Ya'
}

def transliterate(text):
    """Convert Cyrillic to Latin"""
    result = []
    for char in text:
        result.append(CYRILLIC_TO_LATIN.get(char, char))
    return ''.join(result)

def create_username(full_name):
    """
    Create username from full name
    Example: Георги Генов -> g.genov
    """
    parts = full_name.strip().split()
    if len(parts) < 2:
        return transliterate(full_name.lower())
    
    first_name = parts[0]
    last_name = parts[-1]
    
    # First letter of first name + dot + last name
    first_letter = transliterate(first_name[0]).lower()
    last_name_latin = transliterate(last_name).lower()
    
    return f"{first_letter}.{last_name_latin}"

def fix_usernames():
    """Update all director usernames"""
    db = SessionLocal()
    
    try:
        directors = db.query(User).filter(User.role == UserRole.DIRECTOR).all()
        
        print(f"Намерени {len(directors)} директори")
        print("\nПроменени username-и:")
        print("-" * 60)
        
        for director in directors:
            old_username = director.username
            new_username = create_username(director.full_name)
            
            # Проверка дали новото име вече съществува
            existing = db.query(User).filter(
                User.username == new_username,
                User.id != director.id
            ).first()
            
            if existing:
                # Ако съществува, добави номер
                counter = 2
                while True:
                    new_username_try = f"{new_username}{counter}"
                    existing_try = db.query(User).filter(
                        User.username == new_username_try,
                        User.id != director.id
                    ).first()
                    if not existing_try:
                        new_username = new_username_try
                        break
                    counter += 1
            
            director.username = new_username
            print(f"{old_username:40} -> {new_username}")
        
        db.commit()
        
        print("-" * 60)
        print(f"✅ Успешно обновени {len(directors)} потребителя")
        
        print("\n📝 Нови credentials за директори:")
        print("-" * 60)
        for director in directors:
            print(f"{director.full_name:30} -> username: {director.username:20} password: dir123")
        
    except Exception as e:
        print(f"❌ Грешка: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    fix_usernames()
