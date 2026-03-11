# Техническа Спецификация - HR Система

## Общ преглед

HR система, изградена за управление на заявки между директори и отдел Човешки Ресурси. Системата заменя хартиени формуляри и имейл комуникация с централизирана дигитална платформа.

## Архитектура

### Backend (FastAPI + SQLAlchemy)
- **Framework**: FastAPI 0.109.0
- **Database**: SQLite (може лесно да се смени с PostgreSQL/MySQL)
- **ORM**: SQLAlchemy 2.0
- **Authentication**: JWT tokens с bcrypt хеширане
- **File Processing**: Pandas + openpyxl за Excel импорт/експорт

### Frontend (React + TypeScript)
- **Framework**: React 18
- **Language**: TypeScript
- **Routing**: React Router 6
- **State Management**: TanStack Query (React Query)
- **Build Tool**: Vite 5
- **Styling**: Vanilla CSS (може да се добави Tailwind/MUI)

## Database Schema

### Users (Потребители)
- `id` - Primary key
- `username` - Уникално потребителско име
- `email` - Email
- `full_name` - Пълно име
- `hashed_password` - Хеширана парола
- `role` - "hr" или "director"
- `department` - Направление (за директори)
- `is_active` - Активен/деактивиран
- `created_at` - Дата на създаване

### Employees (Служители)
- `id` - Primary key
- `full_name` - Пълно име
- `egn` - ЕГН (уникален)
- `position` - Длъжност
- `department` - Направление
- `level` - Ниво (Junior/Mid/Senior)
- `supervisor_id` - Ръководител (self-reference)
- `base_salary` - Основна заплата
- `additional_salary` - Допълнително възнаграждение
- `daily_rate` - Надница
- `hire_date` - Дата на назначаване
- `probation_end_date` - Край на изпитателен срок
- `termination_date` - Дата на прекратяване
- `it_equipment` - ИТ техника
- `is_active` - Активен статус

### Positions (Длъжности)
- `id` - Primary key
- `title` - Наименование
- `department` - Направление
- `description` - Описание
- `is_active` - Активна

### Requests (Заявки)
- `id` - Primary key
- `request_type` - Тип (recruitment/hiring/termination/change)
- `status` - Статус (pending/in_progress/completed/rejected)
- `submitted_by` - Кой подава (user_id)
- `employee_id` - За кой служител (nullable)
- `department` - Направление
- `position` - Длъжност
- `submitted_date` - Дата на подаване
- `effective_date` - Дата на влизане в сила
- `completed_date` - Дата на изпълнение
- `notes` - Забележки
- `recruitment_details` - JSON данни за подбор
- `hiring_details` - JSON данни за назначаване
- `termination_details` - JSON данни за прекратяване
- `change_details` - JSON данни за промени

### RequestAttachments (Прикачени файлове)
- `id` - Primary key
- `request_id` - Към коя заявка
- `filename` - Име на файла
- `file_path` - Път до файла
- `file_size` - Размер в байтове
- `uploaded_at` - Дата на качване

## API Endpoints

### Authentication
- `POST /api/auth/login` - Вход (username, password)

### Users
- `GET /api/users/me` - Текущ потребител
- `GET /api/users` - Списък потребители (само ЧР)

### Employees
- `GET /api/employees` - Списък служители (с филтри)
- `GET /api/employees/{id}` - Детайли за служител
- `POST /api/employees` - Създаване на служител (само ЧР)
- `POST /api/employees/import` - Импорт от Excel (само ЧР)

### Positions
- `GET /api/positions` - Списък длъжности
- `POST /api/positions` - Създаване на длъжност (само ЧР)

### Requests
- `GET /api/requests` - Списък заявки (с филтри)
- `GET /api/requests/{id}` - Детайли за заявка
- `POST /api/requests` - Създаване на заявка
- `PATCH /api/requests/{id}` - Актуализация (само ЧР)
- `POST /api/requests/{id}/complete` - Маркиране като изпълнена (само ЧР)
- `POST /api/requests/{id}/upload` - Качване на файл

### Statistics
- `GET /api/statistics/dashboard` - Общ преглед (само ЧР)

## Права за достъп

### ЧР роля
- Пълен достъп до всички заявки
- Преглед на всички служители
- Импорт/експорт на данни
- Маркиране на заявки като изпълнени
- Създаване на служители и длъжности
- Достъп до статистика

### Директор роля
- Създаване на заявки
- Преглед на собствени заявки
- Преглед на служители само от своето направление
- Прикачване на файлове към собствени заявки

## Request Types (Типове заявки)

### 1. Recruitment (Подбор)
**Цел**: Организиране на интервюта за нови позиции

**Полета**:
- Длъжност
- Брой позиции
- Изисквания към кандидата
- Направление
- Дата на влизане в сила

**JSON Structure**:
```json
{
  "num_positions": 2,
  "requirements": "3+ години опит с Python, FastAPI..."
}
```

### 2. Hiring (Назначаване)
**Цел**: Назначаване на нов служител

**Полета**:
- Име на кандидат
- ЕГН
- Длъжност
- Основна заплата
- Допълнително възнаграждение
- Надница
- ИТ техника
- Дата на назначаване

**JSON Structure**:
```json
{
  "candidate_name": "Иван Петров",
  "candidate_egn": "9012120123",
  "base_salary": 2500,
  "additional_salary": 500,
  "daily_rate": 120,
  "it_equipment": "Лаптоп Dell, iPhone 13"
}
```

### 3. Termination (Прекратяване)
**Цел**: Прекратяване на трудов договор

**Полета**:
- Служител (избира се от списък)
- Причина за прекратяване
- Дата на прекратяване

**JSON Structure**:
```json
{
  "reason": "По взаимно съгласие"
}
```

### 4. Change (Промяна)
**Цел**: Промяна на възнаграждение, длъжност, ниво и др.

**Полета**:
- Служител (избира се от списък)
- Тип промяна (salary/position/level/department/supervisor)
- Нова стойност

**JSON Structure**:
```json
{
  "change_type": "salary",
  "new_value": "3500"
}
```

## Excel Import Format

Системата поддържа импорт на служители от Excel файлове със следния формат:

### Колони
| Колона | Тип | Задължително | Пример |
|--------|-----|--------------|--------|
| ЕГН | String(10) | Да | 8901010123 |
| Име | String | Да | Георги Димитров |
| Длъжност | String | Не | Разработчик |
| Направление | String | Не | ИТ |
| Ниво | String | Не | Senior |
| Основна заплата | Float | Не | 3000 |
| Допълнително | Float | Не | 500 |
| Надница | Float | Не | 150 |
| Дата на назначаване | Date | Не | 2020-01-15 |

### Поведение при импорт
- Ако служител с ЕГН **съществува** → актуализира се
- Ако служител с ЕГН **не съществува** → създава се нов
- Празни клетки се игнорират (запазват текущата стойност)

## Security Features

### Authentication
- JWT tokens с изтичане след 8 часа
- Bcrypt хеширане на пароли (cost factor 12)
- HTTP-only cookies (може да се добави)

### Authorization
- Role-based access control (RBAC)
- Department-level filtering за директори
- Middleware за проверка на достъп

### Data Protection
- SQL injection защита чрез SQLAlchemy ORM
- Input validation чрез Pydantic schemas
- CORS configuration
- File upload validation

## Performance Optimization

### Backend
- Database connection pooling
- Lazy loading на relationships
- Pagination на списъци
- Caching на често използвани данни (може да се добави)

### Frontend
- React Query за кеширане на заявки
- Code splitting
- Lazy loading на компоненти
- Optimistic updates

## File Storage

### Uploads Directory Structure
```
uploads/
├── request_1/
│   ├── document1.pdf
│   └── document2.xlsx
├── request_2/
│   └── contract.pdf
```

### File Upload Restrictions
- Максимален размер: 10MB (конфигурируем)
- Позволени формати: PDF, XLSX, XLS, DOCX, DOC, JPG, PNG
- Уникални имена чрез UUID

## Environment Variables

### Backend (.env)
```
DATABASE_URL=sqlite:///./hrsys.db
SECRET_KEY=your-secret-key-change-this
UPLOAD_DIR=./uploads
ACCESS_TOKEN_EXPIRE_MINUTES=480
```

### Frontend (vite.config.ts)
```typescript
server: {
  port: 3000,
  proxy: {
    '/api': 'http://localhost:8000'
  }
}
```

## Deployment

### Production Setup

#### Backend
1. Сменете SQLite с PostgreSQL/MySQL
2. Настройте production SECRET_KEY
3. Конфигурирайте Gunicorn/Uvicorn workers
4. Настройте Nginx reverse proxy
5. SSL сертификат

#### Frontend
1. Build: `npm run build`
2. Serve dist/ чрез Nginx
3. Environment variables
4. CDN за static assets (опционално)

### Docker Setup (бъдещо)
```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
  db:
    image: postgres:15
```

## Testing

### Backend Tests (за добавяне)
```bash
pytest tests/
```

### Frontend Tests (за добавяне)
```bash
npm test
```

## Monitoring & Logging

### Backend Logging
- FastAPI access logs
- Application error logs
- Database query logs (dev mode)

### Frontend Logging
- Console errors
- API request failures
- User actions tracking (може да се добави)

## Backup Strategy

### Database Backup
```bash
# SQLite
cp hrsys.db hrsys_backup_$(date +%Y%m%d).db

# PostgreSQL
pg_dump hrsys > backup.sql
```

### File Uploads Backup
```bash
tar -czf uploads_backup_$(date +%Y%m%d).tar.gz uploads/
```

## Maintenance

### Database Migrations
При промяна на schema:
```bash
# Alembic (за добавяне)
alembic revision --autogenerate -m "Add new field"
alembic upgrade head
```

### Data Cleanup
- Архивиране на стари заявки (> 1 година)
- Почистване на неизползвани файлове
- Деактивиране на стари потребители

## Future Enhancements

### Priority 1
- [ ] Email нотификации
- [ ] История на промените
- [ ] PDF експорт на заявки

### Priority 2
- [ ] Mobile приложение
- [ ] Календар с важни дати
- [ ] Dashboard с графики

### Priority 3
- [ ] Интеграция с Бора
- [ ] Двуфакторна автентикация
- [ ] Advanced reporting

## Frequently Asked Questions

### Q: Може ли да се използва с PostgreSQL?
A: Да, променете DATABASE_URL в .env файла.

### Q: Как се добавят нови потребители?
A: Чрез init_db.py или чрез admin panel (за добавяне).

### Q: Поддържа ли множество компании?
A: В момента не, но може лесно да се добави multi-tenancy.

### Q: Как се backup-ва базата?
A: Вижте секция "Backup Strategy" по-горе.

## Support & Contact

За технически въпроси:
- Email: it@company.com
- Slack: #hr-system-support

За бизнес въпроси:
- Email: hr@company.com
