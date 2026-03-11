# Quick Start Guide - HR Система

## Бързо стартиране (5 минути)

### Стъпка 1: Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Linux/Mac: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python init_db.py
python main.py
```

✅ Backend работи на http://localhost:8000

### Стъпка 2: Frontend (в нов терминал)

```bash
cd frontend
npm install
npm run dev
```

✅ Frontend работи на http://localhost:3000

## Най-стабилен начин за стартиране (препоръчително)

От root директорията на проекта:

```bash
./start_hrsys.sh
```

Скриптът:
- Проверява и активира портове `8000` и `3000`
- Стартира backend и frontend с health-check
- Пази PID и логове в `.run/`

Полезни команди:

```bash
./status_hrsys.sh   # статус на портове и процеси
./stop_hrsys.sh     # спиране на системата
```

### Стъпка 3: Вход

Отворете http://localhost:3000 и влезте с:

- **ЧР:** `hr_admin` / `hr123`
- **Директор:** `director_it` / `dir123`

## Основни функции

### Директор може да:
1. Създава заявки (Подбор, Назначаване, Прекратяване, Промяна)
2. Вижда своите заявки
3. Вижда служители от своето направление

### ЧР може да:
1. Вижда всички заявки
2. Филтрира и сортира заявки
3. Маркира заявки като изпълнени
4. Импортира данни от Excel
5. Вижда статистика

## Типични сценарии

### Сценарий 1: Нова заявка за подбор
1. Вход като директор
2. "Нова заявка"
3. Тип: "Подбор"
4. Изберете длъжност
5. Брой позиции: 2
6. Изпратете

### Сценарий 2: Назначаване
1. Вход като директор
2. "Нова заявка"
3. Тип: "Назначаване"
4. Име: "Иван Петров"
5. ЕГН: "9012120123"
6. Длъжност, заплата и др.
7. Изпратете

### Сценарий 3: ЧР обработва заявка
1. Вход като ЧР
2. Прегледайте заявките
3. Филтрирайте по "Чакащи"
4. Натиснете "✓ Готово" на заявка

### Сценарий 4: Импорт на служители
1. Вход като ЧР
2. "Импорт данни"
3. Изтеглете примерния файл
4. Попълнете Excel
5. Качете файла

## Полезни команди

```bash
# Backend
python init_db.py          # Инициализация на DB
python main.py             # Стартиране

# Frontend
npm run dev                # Development сървър
npm run build              # Production build
npm run preview            # Preview на build

# Database
rm backend/hrsys.db        # Изтриване на DB
python backend/init_db.py  # Пресъздаване
```

## API тестване

Отворете http://localhost:8000/docs за Swagger UI

## Често срещани проблеми

**"Module not found"**
```bash
pip install -r requirements.txt
```

**"Port already in use"**
```bash
# Backend - променете порта в main.py
# Frontend - vite ще предложи друг порт автоматично
```

**"Database locked"**
```bash
# Спрете всички процеси и рестартирайте
```

## Готово! 🎉

Системата е готова за използване. За повече информация вижте пълния README.md
