"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, date
from models import UserRole, RequestType, RequestStatus


# Auth schemas
class LoginRequest(BaseModel):
    username: str
    password: str


# User schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: str
    role: UserRole
    department: Optional[str] = None


class UserCreate(UserBase):
    password: str


class User(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


# Employee schemas
class EmployeeBase(BaseModel):
    full_name: str
    egn: Optional[str] = None
    position: Optional[str] = None
    department: Optional[str] = None
    level: Optional[str] = None
    supervisor_id: Optional[int] = None
    base_salary: float = 0
    additional_salary: float = 0
    daily_rate: float = 0
    daily_rate_province: float = 0
    daily_rate_sofia: float = 0
    dtb_allowance: float = 0
    hire_date: Optional[date] = None
    probation_end_date: Optional[date] = None
    it_equipment: Optional[str] = None
    notes: Optional[str] = None


class EmployeeCreate(EmployeeBase):
    pass


class Employee(EmployeeBase):
    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


# Position schemas
class PositionBase(BaseModel):
    title: str
    department: Optional[str] = None
    description: Optional[str] = None


class PositionCreate(PositionBase):
    pass


class Position(PositionBase):
    id: int
    is_active: bool
    
    class Config:
        from_attributes = True


# Request schemas
class RequestBase(BaseModel):
    request_type: RequestType
    employee_id: Optional[int] = None
    assigned_to: Optional[int] = None
    deadline: Optional[date] = None
    effective_date: Optional[date] = None
    department: Optional[str] = None
    position: Optional[str] = None
    notes: Optional[str] = None
    recruitment_details: Optional[str] = None
    hiring_details: Optional[str] = None
    termination_details: Optional[str] = None
    change_details: Optional[str] = None


class RequestCreate(RequestBase):
    pass


class UserSimple(BaseModel):
    """Опростена информация за потребител"""
    id: int
    username: str
    full_name: str
    role: UserRole
    
    class Config:
        from_attributes = True


class Request(RequestBase):
    id: int
    status: RequestStatus
    submitted_by: int
    submitted_date: datetime
    completed_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class RequestWithUsers(Request):
    """Заявка с информация за потребителите"""
    submitted_by_user: Optional[UserSimple] = None
    assigned_to_user: Optional[UserSimple] = None
    employee: Optional['Employee'] = None  # Информация за служителя (при прекратяване/промяна)
    
    class Config:
        from_attributes = True


class RequestUpdate(BaseModel):
    status: Optional[RequestStatus] = None
    assigned_to: Optional[int] = None
    deadline: Optional[date] = None
    notes: Optional[str] = None
    completed_date: Optional[datetime] = None


# Attachment schemas
class AttachmentBase(BaseModel):
    filename: str
    file_size: int


class Attachment(AttachmentBase):
    id: int
    request_id: int
    uploaded_at: datetime
    
    class Config:
        from_attributes = True


# Import/Export schemas
class EmployeeImport(BaseModel):
    employees: List[EmployeeCreate]
