"""
Utility functions
"""
import os
import uuid
from typing import List
from fastapi import UploadFile
import pandas as pd
from sqlalchemy.orm import Session
from models import Employee


async def save_upload_file(file: UploadFile, upload_dir: str, prefix: str = "") -> str:
    """Запазване на качен файл"""
    # Създаване на уникално име на файл
    ext = os.path.splitext(file.filename)[1]
    unique_filename = f"{prefix}_{uuid.uuid4()}{ext}"
    file_path = os.path.join(upload_dir, unique_filename)
    
    # Запазване на файла
    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)
    
    return file_path


async def import_employees_from_excel(file: UploadFile, db: Session) -> dict:
    """
    Импорт на служители от Excel файл
    Очакван формат: ЕГН, Име, Длъжност, Направление, Основна заплата, Допълнително, Надница
    """
    # Запазване на временен файл
    temp_path = f"/tmp/{uuid.uuid4()}.xlsx"
    with open(temp_path, "wb") as f:
        content = await file.read()
        f.write(content)
    
    try:
        # Четене на Excel файла
        df = pd.read_excel(temp_path)
        
        # Мапинг на колоните (адаптирайте според вашия формат)
        column_mapping = {
            'ЕГН': 'egn',
            'Име': 'full_name',
            'Длъжност': 'position',
            'Направление': 'department',
            'Ниво': 'level',
            'Основна заплата': 'base_salary',
            'Допълнително': 'additional_salary',
            'Надница': 'daily_rate',
            'Дата на назначаване': 'hire_date'
        }
        
        # Преименуване на колоните
        df = df.rename(columns=column_mapping)
        
        imported_count = 0
        updated_count = 0
        errors = []
        
        for index, row in df.iterrows():
            try:
                # Проверка дали служителят съществува
                existing_employee = None
                if pd.notna(row.get('egn')):
                    existing_employee = db.query(Employee).filter(Employee.egn == row['egn']).first()
                
                if existing_employee:
                    # Актуализация на съществуващ служител
                    for col, value in row.items():
                        if pd.notna(value) and hasattr(existing_employee, col):
                            setattr(existing_employee, col, value)
                    updated_count += 1
                else:
                    # Създаване на нов служител
                    employee_data = {}
                    for col, value in row.items():
                        if pd.notna(value):
                            employee_data[col] = value
                    
                    if 'full_name' not in employee_data:
                        errors.append(f"Ред {index + 2}: Липсва име на служител")
                        continue
                    
                    employee = Employee(**employee_data)
                    db.add(employee)
                    imported_count += 1
                
            except Exception as e:
                errors.append(f"Ред {index + 2}: {str(e)}")
        
        db.commit()
        
        return {
            "success": True,
            "imported": imported_count,
            "updated": updated_count,
            "errors": errors
        }
        
    finally:
        # Изтриване на временния файл
        if os.path.exists(temp_path):
            os.remove(temp_path)
