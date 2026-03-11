"""
Main FastAPI application
"""
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
import os
import json
from datetime import datetime, timedelta
from io import BytesIO
from urllib.parse import quote

from database import engine, get_db, Base
from models import User, Employee, Position, Request, RequestAttachment, RequestType, RequestStatus, UserRole
import schemas
from auth import get_current_user, create_access_token
from utils import save_upload_file, import_employees_from_excel
from generate_forms import generate_form

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="HR System", version="1.0.0")

# CORS настройки
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:5173", "http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Създаване на директория за файлове
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Static files
if os.path.exists(UPLOAD_DIR):
    app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/")
async def root():
    return {"message": "HR System API", "version": "1.0.0"}


# =============== AUTH ENDPOINTS ===============
@app.post("/api/auth/login")
async def login(credentials: schemas.LoginRequest, db: Session = Depends(get_db)):
    """Вход в системата"""
    from auth import verify_password
    
    user = db.query(User).filter(User.username == credentials.username).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Грешно потребителско име или парола")
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer", "user": schemas.User.model_validate(user)}


# =============== USER ENDPOINTS ===============
@app.get("/users/me", response_model=schemas.User)
async def get_current_user_info_short(current_user: User = Depends(get_current_user)):
    """Информация за текущия потребител (кратък път)"""
    return current_user


@app.get("/api/users/me", response_model=schemas.User)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Информация за текущия потребител"""
    return current_user


@app.get("/api/users", response_model=List[schemas.User])
async def get_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Списък с потребители (само за ЧР)"""
    if current_user.role not in ["hr", "hr_director"]:
        raise HTTPException(status_code=403, detail="Нямате права за достъп")
    
    users = db.query(User).offset(skip).limit(limit).all()
    return users


@app.get("/api/hr-users", response_model=List[schemas.UserSimple])
async def get_hr_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Списък с HR потребители (за назначаване на отговорници)"""
    if current_user.role not in ["hr", "hr_director"]:
        raise HTTPException(status_code=403, detail="Нямате права за достъп")
    
    # Само HR служители (роля 'hr'), които НЕ са директори, могат да бъдат отговорници
    hr_users = db.query(User).filter(
        User.is_active == True,
        User.role == UserRole.HR,
        User.is_hr_director == False
    ).all()
    return hr_users


# =============== EMPLOYEE ENDPOINTS ===============
@app.get("/api/employees", response_model=List[schemas.Employee])
async def get_employees(
    skip: int = 0,
    limit: int = 1000,
    department: Optional[str] = None,
    is_active: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Списък със служители"""
    query = db.query(Employee).filter(Employee.is_active == is_active)
    
    # Директорите виждат само служителите от тяхното направление
    if current_user.role.value.upper() == 'DIRECTOR' and current_user.department:
        query = query.filter(Employee.department == current_user.department)
    
    if department:
        query = query.filter(Employee.department == department)
    
    employees = query.offset(skip).limit(limit).all()
    return employees


@app.get("/api/employees/{employee_id}", response_model=schemas.Employee)
async def get_employee(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Информация за служител"""
    employee = db.query(Employee).filter(Employee.id == employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Служителят не е намерен")
    
    # Проверка за права
    if current_user.role.value.upper() == 'DIRECTOR' and employee.department != current_user.department:
        raise HTTPException(status_code=403, detail="Нямате права за достъп")
    
    return employee


@app.post("/api/employees", response_model=schemas.Employee)
async def create_employee(
    employee: schemas.EmployeeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Създаване на служител (само за ЧР)"""
    if current_user.role not in ["hr", "hr_director"]:
        raise HTTPException(status_code=403, detail="Нямате права за създаване на служители")
    
    db_employee = Employee(**employee.dict())
    db.add(db_employee)
    db.commit()
    db.refresh(db_employee)
    return db_employee


@app.post("/api/employees/import")
async def import_employees(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Импорт на служители от Excel файл (само за ЧР)"""
    if current_user.role not in ["hr", "hr_director"]:
        raise HTTPException(status_code=403, detail="Нямате права за импорт")
    
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Моля качете Excel файл")
    
    try:
        result = await import_employees_from_excel(file, db)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Грешка при импорт: {str(e)}")


# =============== POSITION ENDPOINTS ===============
@app.get("/api/positions", response_model=List[schemas.Position])
async def get_positions(
    skip: int = 0,
    limit: int = 100,
    is_active: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Списък с длъжности"""
    positions = db.query(Position).filter(Position.is_active == is_active).offset(skip).limit(limit).all()
    return positions


@app.post("/api/positions", response_model=schemas.Position)
async def create_position(
    position: schemas.PositionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Създаване на длъжност (само за ЧР)"""
    if current_user.role != "hr":
        raise HTTPException(status_code=403, detail="Нямате права за създаване на длъжности")
    
    db_position = Position(**position.dict())
    db.add(db_position)
    db.commit()
    db.refresh(db_position)
    return db_position


# =============== REQUEST ENDPOINTS ===============
@app.get("/api/requests", response_model=List[schemas.RequestWithUsers])
async def get_requests(
    skip: int = 0,
    limit: int = 100,
    request_type: Optional[RequestType] = None,
    status: Optional[RequestStatus] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Списък със заявки"""
    query = db.query(Request).options(
        joinedload(Request.submitted_by_user),
        joinedload(Request.assigned_to_user),
        joinedload(Request.employee)
    )
    
    # Директорите виждат само своите заявки
    if current_user.role.value.upper() == 'DIRECTOR':
        query = query.filter(Request.submitted_by == current_user.id)
    
    # HR служители и директори виждат всички заявки (няма ограничение)
    
    if request_type:
        query = query.filter(Request.request_type == request_type)
    
    if status:
        query = query.filter(Request.status == status)
    
    requests = query.order_by(Request.submitted_date.desc()).offset(skip).limit(limit).all()
    return requests


@app.get("/api/requests/{request_id}", response_model=schemas.RequestWithUsers)
async def get_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Информация за заявка"""
    request = db.query(Request).options(
        joinedload(Request.submitted_by_user),
        joinedload(Request.assigned_to_user),
        joinedload(Request.employee)
    ).filter(Request.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Заявката не е намерена")
    
    # Проверка за права
    if current_user.role.value.upper() == 'DIRECTOR' and request.submitted_by != current_user.id:
        raise HTTPException(status_code=403, detail="Нямате права за достъп")
    
    return request


@app.post("/api/requests", response_model=schemas.Request)
async def create_request(
    request: schemas.RequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Създаване на заявка"""
    db_request = Request(
        **request.dict(),
        submitted_by=current_user.id,
        status=RequestStatus.PENDING
    )
    db.add(db_request)
    db.commit()
    db.refresh(db_request)
    return db_request


@app.patch("/api/requests/{request_id}", response_model=schemas.RequestWithUsers)
async def update_request(
    request_id: int,
    request_update: schemas.RequestUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Актуализация на заявка (само за ЧР)"""
    if current_user.role not in ["hr", "hr_director"]:
        raise HTTPException(status_code=403, detail="Нямате права за актуализация на заявки")
    
    db_request = db.query(Request).filter(Request.id == request_id).first()
    if not db_request:
        raise HTTPException(status_code=404, detail="Заявката не е намерена")
    
    for key, value in request_update.dict(exclude_unset=True).items():
        setattr(db_request, key, value)
    
    db.commit()
    db.refresh(db_request)
    return db_request


@app.post("/api/requests/{request_id}/complete")
async def complete_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Маркиране на заявка като изпълнена (само за ЧР)"""
    if current_user.role not in ["hr", "hr_director"]:
        raise HTTPException(status_code=403, detail="Нямате права")
    
    db_request = db.query(Request).filter(Request.id == request_id).first()
    if not db_request:
        raise HTTPException(status_code=404, detail="Заявката не е намерена")
    
    db_request.status = RequestStatus.COMPLETED
    db_request.completed_date = datetime.utcnow()
    db.commit()
    
    return {"message": "Заявката е маркирана като изпълнена"}


@app.delete("/api/requests/{request_id}")
async def delete_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Изтриване на заявка (само за директор ЧР)"""
    if current_user.role != "hr_director":
        raise HTTPException(status_code=403, detail="Само директорът на ЧР може да изтрива заявки")
    
    db_request = db.query(Request).filter(Request.id == request_id).first()
    if not db_request:
        raise HTTPException(status_code=404, detail="Заявката не е намерена")
    
    # Изтриване на прикачените файлове
    attachments = db.query(RequestAttachment).filter(RequestAttachment.request_id == request_id).all()
    for attachment in attachments:
        # Изтриване на физическия файл
        if attachment.file_path and os.path.exists(attachment.file_path):
            os.remove(attachment.file_path)
        db.delete(attachment)
    
    # Изтриване на заявката
    db.delete(db_request)
    db.commit()
    
    return {"message": "Заявката е изтрита успешно"}


@app.post("/api/requests/{request_id}/upload")
async def upload_attachment(
    request_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Прикачване на файл към заявка"""
    request = db.query(Request).filter(Request.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Заявката не е намерена")
    
    # Проверка за права
    if current_user.role.value.upper() == 'DIRECTOR' and request.submitted_by != current_user.id:
        raise HTTPException(status_code=403, detail="Нямате права за качване на файлове към тази заявка")
    
    file_path = await save_upload_file(file, UPLOAD_DIR, f"request_{request_id}")
    
    attachment = RequestAttachment(
        request_id=request_id,
        filename=file.filename,
        file_path=file_path,
        file_size=file.size or 0
    )
    db.add(attachment)
    db.commit()
    
    return {"message": "Файлът е качен успешно", "filename": file.filename}


# =============== STATISTICS ENDPOINTS ===============
@app.get("/api/statistics/dashboard")
async def get_dashboard_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Статистика за dashboard (само за ЧР)"""
    user_role = current_user.role.value.upper() if hasattr(current_user.role, 'value') else str(current_user.role).upper()
    if user_role not in ["HR", "HR_DIRECTOR"]:
        raise HTTPException(status_code=403, detail="Нямате права за достъп")
    
    total_employees = db.query(Employee).filter(Employee.is_active == True).count()
    total_requests = db.query(Request).count()
    pending_requests = db.query(Request).filter(Request.status == RequestStatus.PENDING).count()
    completed_requests = db.query(Request).filter(Request.status == RequestStatus.COMPLETED).count()
    rejected_requests = db.query(Request).filter(Request.status == RequestStatus.REJECTED).count()
    
    # За процент изпълнени - само заявките на текущия потребител
    user_total_requests = db.query(Request).filter(Request.submitted_by == current_user.id).count()
    user_completed_requests = db.query(Request).filter(
        Request.submitted_by == current_user.id,
        Request.status == RequestStatus.COMPLETED
    ).count()
    
    requests_by_type = {}
    for req_type in RequestType:
        count = db.query(Request).filter(Request.request_type == req_type).count()
        requests_by_type[req_type.value] = count
    
    # Статистика по служители на ЧР (само обикновени HR служители, без директор)
    hr_users = db.query(User).filter(
        User.role == UserRole.HR,
        (User.is_hr_director == False) | (User.is_hr_director == None)
    ).all()
    hr_statistics = []
    
    for hr_user in hr_users:
        # Необработени заявки (pending и in_progress, assigned на него)
        unprocessed_count = db.query(Request).filter(
            Request.assigned_to == hr_user.id,
            Request.status.in_([RequestStatus.PENDING, RequestStatus.IN_PROGRESS])
        ).count()
        
        # Обработени заявки (completed и rejected, assigned на него)
        processed_count = db.query(Request).filter(
            Request.assigned_to == hr_user.id,
            Request.status.in_([RequestStatus.COMPLETED, RequestStatus.REJECTED])
        ).count()
        
        hr_statistics.append({
            "name": hr_user.full_name,
            "unprocessed": unprocessed_count,
            "processed": processed_count
        })
    
    # Справка за край на изпитателен срок (hire_date + 6 месеца)
    probation_ending = []
    today = datetime.now().date()
    # Взимаме служители с hire_date в последните 6 месеца
    six_months_ago = today - timedelta(days=180)
    employees_with_hire_date = db.query(Employee).filter(
        Employee.is_active == True,
        Employee.hire_date.isnot(None),
        Employee.hire_date >= six_months_ago
    ).all()
    
    for emp in employees_with_hire_date:
        if emp.hire_date:
            # Изчисляваме края на изпитателния срок (hire_date + 6 месеца)
            probation_end = emp.hire_date + timedelta(days=180)  # ~6 месеца
            days_until_end = (probation_end - today).days
            
            # Показваме служители, чийто изпитателен срок изтича в следващите 60 дни или наскоро е изтекъл
            if -30 <= days_until_end <= 60:
                probation_ending.append({
                    "employee_name": emp.full_name,
                    "position": emp.position or "-",
                    "department": emp.department or "-",
                    "hire_date": emp.hire_date.isoformat(),
                    "probation_end_date": probation_end.isoformat(),
                    "days_until_end": days_until_end
                })
    
    # Сортировка по дни до край на изпитателен срок
    probation_ending.sort(key=lambda x: x["days_until_end"])
    
    # Справка за препоръчани служители
    recommended_employees = []
    # Взимаме завършени hiring заявки с hiring_details
    hiring_requests = db.query(Request).filter(
        Request.request_type == RequestType.HIRING,
        Request.status == RequestStatus.COMPLETED,
        Request.hiring_details.isnot(None)
    ).all()
    
    for req in hiring_requests:
        if req.hiring_details:
            try:
                details = json.loads(req.hiring_details)
                recommended_by = details.get("recommended_by", "").strip()
                
                if recommended_by:  # Ако има препоръчващ
                    candidate_name = details.get("candidate_name", "Неизвестен")
                    recommended_employees.append({
                        "candidate_name": candidate_name,
                        "recommended_by": recommended_by,
                        "position": req.position or "-",
                        "department": req.department or "-",
                        "hire_date": req.effective_date.isoformat() if req.effective_date else "-"
                    })
            except (json.JSONDecodeError, AttributeError):
                # Игнорираме грешки при парсване
                pass
    
    return {
        "total_employees": total_employees,
        "total_requests": total_requests,
        "pending_requests": pending_requests,
        "completed_requests": completed_requests,
        "rejected_requests": rejected_requests,
        "user_total_requests": user_total_requests,
        "user_completed_requests": user_completed_requests,
        "requests_by_type": requests_by_type,
        "hr_statistics": hr_statistics,
        "probation_ending": probation_ending,
        "recommended_employees": recommended_employees
    }


@app.get("/api/requests/{request_id}/generate-form")
async def generate_request_form(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Генерира бланка за заявка"""
    # Намери заявката
    request = db.query(Request).filter(Request.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Заявката не е намерена")
    
    # Провери права
    if current_user.role not in ["hr", "hr_director"] and request.submitted_by != current_user.id:
        raise HTTPException(status_code=403, detail="Нямате права за достъп до тази заявка")
    
    # Намери служителя
    employee = None
    if request.employee_id:
        employee = db.query(Employee).filter(Employee.id == request.employee_id).first()
    
    # Намери подателя
    submitter = db.query(User).filter(User.id == request.submitted_by).first()
    
    # Генерира документа
    try:
        doc = generate_form(request, employee, submitter)
        
        # Запази в BytesIO
        file_stream = BytesIO()
        doc.save(file_stream)
        file_stream.seek(0)
        
        # Име на файла
        type_labels = {
            'recruitment': 'Подбор',
            'hiring': 'Назначаване',
            'termination': 'Прекратяване',
            'change': 'Промяна'
        }
        filename = f"{type_labels.get(request.request_type, 'Заявка')}_{request.id}.docx"
        filename_encoded = quote(filename)
        
        # Върни като download
        return StreamingResponse(
            file_stream,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": f"attachment; filename*=UTF-8''{filename_encoded}"}
        )
    except Exception as e:
        import traceback
        print(f"ERROR generating form: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Грешка при генериране на бланка: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
