"""
Database models for HR System
"""
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text, Date, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base
import enum


class UserRole(str, enum.Enum):
    HR = "hr"
    HR_DIRECTOR = "hr_director"  # Директор Човешки Ресурси
    DIRECTOR = "director"


class RequestType(str, enum.Enum):
    RECRUITMENT = "recruitment"  # Подбор
    HIRING = "hiring"  # Назначаване
    TERMINATION = "termination"  # Прекратяване
    CHANGE = "change"  # Промяна


class RequestStatus(str, enum.Enum):
    PENDING = "pending"  # Чакаща
    IN_PROGRESS = "in_progress"  # В процес
    COMPLETED = "completed"  # Изпълнена
    REJECTED = "rejected"  # Отхвърлена


class User(Base):
    """Потребители на системата (директори и ЧР)"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    full_name = Column(String(200), nullable=False)
    hashed_password = Column(String(200), nullable=False)
    role = Column(SQLEnum(UserRole), nullable=False)
    department = Column(String(200))  # За директори - тяхното направление
    is_hr_director = Column(Boolean, default=False)  # Директор ЧР (не може да е отговорник)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    submitted_requests = relationship("Request", back_populates="submitted_by_user", foreign_keys="Request.submitted_by")
    assigned_requests = relationship("Request", back_populates="assigned_to_user", foreign_keys="Request.assigned_to")


class Employee(Base):
    """Служители"""
    __tablename__ = "employees"
    
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(200), nullable=False)
    egn = Column(String(10), unique=True)  # ЕГН
    position = Column(String(200))  # Длъжност
    department = Column(String(200))  # Направление
    level = Column(String(100))  # Ниво
    supervisor_id = Column(Integer, ForeignKey("employees.id"))  # Ръководител
    supervisor = relationship("Employee", remote_side=[id])
    
    base_salary = Column(Float, default=0)  # Основна заплата / Щатна заплата
    additional_salary = Column(Float, default=0)  # Допълнително възнаграждение
    daily_rate = Column(Float, default=0)  # Надница (стара)
    daily_rate_province = Column(Float, default=0)  # Твърда надница провинция
    daily_rate_sofia = Column(Float, default=0)  # Твърда надница София
    dtb_allowance = Column(Float, default=0)  # ДТБ - Добавка трудова безопасност
    
    hire_date = Column(Date)  # Дата на назначаване / Дата на постъпване
    probation_end_date = Column(Date)  # Край на изпитателен срок
    termination_date = Column(Date)  # Дата на прекратяване
    
    it_equipment = Column(Text)  # ИТ техника
    notes = Column(Text)
    
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    requests = relationship("Request", back_populates="employee")


class Position(Base):
    """Длъжности"""
    __tablename__ = "positions"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False, unique=True)
    department = Column(String(200))
    description = Column(Text)
    is_active = Column(Boolean, default=True)


class Request(Base):
    """Заявки (Подбор, Назначаване, Прекратяване, Промени)"""
    __tablename__ = "requests"
    
    id = Column(Integer, primary_key=True, index=True)
    request_type = Column(SQLEnum(RequestType), nullable=False)
    status = Column(SQLEnum(RequestStatus), default=RequestStatus.PENDING)
    
    # Кой подава заявката
    submitted_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    submitted_by_user = relationship("User", back_populates="submitted_requests", foreign_keys=[submitted_by])
    
    # Кой отговаря за заявката (HR служител)
    assigned_to = Column(Integer, ForeignKey("users.id"))
    assigned_to_user = relationship("User", back_populates="assigned_requests", foreign_keys=[assigned_to])
    
    # Срок за изпълнение
    deadline = Column(Date)
    
    # За кой служител е заявката (ако има такъв)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    employee = relationship("Employee", back_populates="requests")
    
    # Дати
    submitted_date = Column(DateTime, default=datetime.utcnow)  # Дата на подаване
    effective_date = Column(Date)  # Дата на влизане в сила
    completed_date = Column(DateTime)  # Дата на изпълнение
    
    # Общи данни
    department = Column(String(200))
    position = Column(String(200))
    notes = Column(Text)
    
    # Специфични полета в JSON формат или отделни колони
    # За подбор
    recruitment_details = Column(Text)  # JSON: брой позиции, изисквания и т.н.
    
    # За назначаване
    hiring_details = Column(Text)  # JSON: данни за новия служител
    
    # За прекратяване
    termination_details = Column(Text)  # JSON: причина, дата и т.н.
    
    # За промени
    change_details = Column(Text)  # JSON: какво се променя
    
    # Прикачени файлове
    attachments = relationship("RequestAttachment", back_populates="request")
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class RequestAttachment(Base):
    """Прикачени файлове към заявки"""
    __tablename__ = "request_attachments"
    
    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("requests.id"), nullable=False)
    request = relationship("Request", back_populates="attachments")
    
    filename = Column(String(500), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(Integer)  # В байтове
    uploaded_at = Column(DateTime, default=datetime.utcnow)
