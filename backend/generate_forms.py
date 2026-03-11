"""
Генериране на бланки от заявки
"""
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from datetime import datetime
import json
from typing import Dict, Any, Optional, Union
from models import Request, Employee, User


def format_date(date_value: Union[str, datetime, None]) -> str:
    """Форматира дата към формат ДД.ММ.ГГГГ"""
    if date_value is None:
        return "Не е посочена"
    
    if isinstance(date_value, str):
        try:
            date_obj = datetime.fromisoformat(date_value)
        except (ValueError, TypeError):
            return date_value
    elif isinstance(date_value, datetime):
        date_obj = date_value
    else:
        return "Не е посочена"
    
    return date_obj.strftime("%d.%m.%Y")


def add_table_border(table):
    """Добавя граници на таблица"""
    tbl = table._element
    tblPr = tbl.tblPr
    if tblPr is None:
        tblPr = OxmlElement('w:tblPr')
        tbl.insert(0, tblPr)
    
    tblBorders = OxmlElement('w:tblBorders')
    for border_name in ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']:
        border = OxmlElement(f'w:{border_name}')
        border.set(qn('w:val'), 'single')
        border.set(qn('w:sz'), '4')
        border.set(qn('w:space'), '0')
        border.set(qn('w:color'), '000000')
        tblBorders.append(border)
    
    tblPr.append(tblBorders)


def generate_recruitment_form(request: Request, employee: Optional[Employee], user: User) -> Document:
    """Генерира бланка за подбор на персонал"""
    doc = Document()
    
    # Настройки на страницата
    section = doc.sections[0]
    section.top_margin = Cm(2)
    section.bottom_margin = Cm(2)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2)
    
    # Данни от заявката
    details = json.loads(request.recruitment_details) if request.recruitment_details else {}
    
    # Хедър с входящ номер (вдясно)
    header = doc.add_paragraph()
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = header.add_run(f"Вх. № {request.id} от {format_date(request.submitted_date)}")
    run.font.size = Pt(10)
    
    doc.add_paragraph()
    
    # Заглавие
    title = doc.add_paragraph()
    title_run = title.add_run("ЗАЯВКА ЗА ПОДБОР НА ПЕРСОНАЛ")
    title_run.bold = True
    title_run.font.size = Pt(16)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph()
    
    # Таблица с основни данни
    table = doc.add_table(rows=6, cols=2)
    table.style = 'Table Grid'
    add_table_border(table)
    
    # Ред 1
    table.rows[0].cells[0].text = "ЗАЯВИТЕЛ:"
    table.rows[0].cells[0].paragraphs[0].runs[0].bold = True
    table.rows[0].cells[1].text = user.full_name
    
    # Ред 2
    table.rows[1].cells[0].text = "ДЛЪЖНОСТ:"
    table.rows[1].cells[0].paragraphs[0].runs[0].bold = True
    role_label = "Директор ЧР" if user.role == "hr_director" else ("ЧР" if user.role == "hr" else "Директор")
    table.rows[1].cells[1].text = role_label
    
    # Ред 3
    table.rows[2].cells[0].text = "НАПРАВЛЕНИЕ:"
    table.rows[2].cells[0].paragraphs[0].runs[0].bold = True
    table.rows[2].cells[1].text = request.department or user.department or "Не е посочено"
    
    # Ред 4
    table.rows[3].cells[0].text = "ДЛЪЖНОСТ ЗА ПОДБОР:"
    table.rows[3].cells[0].paragraphs[0].runs[0].bold = True
    table.rows[3].cells[1].text = request.position or "Не е посочена"
    
    # Ред 5
    table.rows[4].cells[0].text = "БРОЙ ПОЗИЦИИ:"
    table.rows[4].cells[0].paragraphs[0].runs[0].bold = True
    table.rows[4].cells[1].text = str(details.get('num_positions', 1))
    
    # Ред 6
    table.rows[5].cells[0].text = "ДАТА НА ЗАЯВКА:"
    table.rows[5].cells[0].paragraphs[0].runs[0].bold = True
    table.rows[5].cells[1].text = format_date(request.submitted_date)
    
    # Задай ширина на колоните
    for row in table.rows:
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    doc.add_paragraph()
    
    # Изисквания към кандидатите
    doc.add_paragraph().add_run("ИЗИСКВАНИЯ КЪМ КАНДИДАТА:").bold = True
    doc.add_paragraph()
    
    req_table = doc.add_table(rows=0, cols=2)
    req_table.style = 'Table Grid'
    add_table_border(req_table)
    
    # Образование
    if details.get('education'):
        row = req_table.add_row()
        row.cells[0].text = "Образование:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = details['education']
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Опит
    if details.get('experience'):
        row = req_table.add_row()
        row.cells[0].text = "Опит по специалността:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = details['experience']
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Ключови компетенции
    if details.get('key_competencies'):
        row = req_table.add_row()
        row.cells[0].text = "Ключови компетенции:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = details['key_competencies']
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Езикови умения
    if details.get('language_skills'):
        row = req_table.add_row()
        row.cells[0].text = "Езикови умения:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = details['language_skills']
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Компютърни умения
    if details.get('computer_skills'):
        row = req_table.add_row()
        row.cells[0].text = "Компютърни умения:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = details['computer_skills']
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    doc.add_paragraph()
    
    # Условия на труд
    doc.add_paragraph().add_run("УСЛОВИЯ НА ТРУД:").bold = True
    doc.add_paragraph()
    
    conditions_table = doc.add_table(rows=0, cols=2)
    conditions_table.style = 'Table Grid'
    add_table_border(conditions_table)
    
    # Тип заетост
    employment_labels = {'permanent': 'Постоянна', 'temporary': 'Временна'}
    if details.get('employment_type'):
        row = conditions_table.add_row()
        row.cells[0].text = "Тип заетост:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = employment_labels.get(details['employment_type'], details['employment_type'])
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Вид договор
    contract_labels = {'employment': 'Трудов договор', 'civil': 'Граждански договор', 'apprenticeship': 'Договор за ученичество'}
    if details.get('contract_type_recruitment'):
        row = conditions_table.add_row()
        row.cells[0].text = "Вид договор:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = contract_labels.get(details['contract_type_recruitment'], details['contract_type_recruitment'])
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Изпитателен период
    if details.get('probation_period_recruitment'):
        row = conditions_table.add_row()
        row.cells[0].text = "Изпитателен период:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = "Да" if details['probation_period_recruitment'] else "Не"
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Други специфики
    if details.get('other_specifics'):
        row = conditions_table.add_row()
        row.cells[0].text = "Други специфики:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = details['other_specifics']
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    doc.add_paragraph()
    
    # Възнаграждение
    doc.add_paragraph().add_run("ВЪЗНАГРАЖДЕНИЕ:").bold = True
    doc.add_paragraph()
    
    salary_table = doc.add_table(rows=0, cols=2)
    salary_table.style = 'Table Grid'
    add_table_border(salary_table)
    
    # Стартово
    if details.get('starting_salary'):
        row = salary_table.add_row()
        row.cells[0].text = "Стартово (основна заплата):"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = f"{details['starting_salary']} лв"
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # След изпитателен период
    if details.get('salary_after_probation'):
        row = salary_table.add_row()
        row.cells[0].text = "След изпитателния период:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = f"{details['salary_after_probation']} лв"
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Социални придобивки
    if details.get('social_benefits'):
        row = salary_table.add_row()
        row.cells[0].text = "Социални придобивки:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = details['social_benefits']
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    doc.add_paragraph()
    
    # Информация за провеждане на подбора
    doc.add_paragraph().add_run("ИНФОРМАЦИЯ ЗА ПРОВЕЖДАНЕ НА ПОДБОРА:").bold = True
    doc.add_paragraph()
    
    selection_table = doc.add_table(rows=0, cols=2)
    selection_table.style = 'Table Grid'
    add_table_border(selection_table)
    
    # Публикуване на обява
    if details.get('publish_announcement') is not None:
        row = selection_table.add_row()
        row.cells[0].text = "Публикуване на обява:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = "Да" if details['publish_announcement'] else "Не"
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Предварителен подбор
    if details.get('cv_screening_by'):
        row = selection_table.add_row()
        row.cells[0].text = "Предварителен подбор по автобиографии:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = details['cv_screening_by']
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Интервю
    interview_labels = {'hr': 'От служител на отдел ЧР', 'director': 'От директор направление', 'employee': 'От служител направление'}
    if details.get('interview_conducted_by'):
        row = selection_table.add_row()
        row.cells[0].text = "Интервюто ще се проведе:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = interview_labels.get(details['interview_conducted_by'], details['interview_conducted_by'])
        row.cells[0].width = Cm(5)
        row.cells[1].width = Cm(11)
    
    # Общи изисквания
    if details.get('requirements'):
        doc.add_paragraph()
        doc.add_paragraph().add_run("ОБЩИ ИЗИСКВАНИЯ:").bold = True
        req_para = doc.add_paragraph(details['requirements'])
        req_para.paragraph_format.left_indent = Cm(0.5)
    
    # Забележки
    if request.notes:
        doc.add_paragraph()
        doc.add_paragraph().add_run("ЗАБЕЛЕЖКИ:").bold = True
        notes_para = doc.add_paragraph(request.notes)
        notes_para.paragraph_format.left_indent = Cm(0.5)
    
    # Подписи
    doc.add_paragraph()
    doc.add_paragraph()
    
    signature_table = doc.add_table(rows=1, cols=2)
    signature_table.rows[0].cells[0].text = f"Заявител: {user.full_name}\n\n_______________________\n        (подпис)"
    signature_table.rows[0].cells[1].text = f"Дата: {format_date(request.submitted_date)}"
    
    return doc


def generate_hiring_form(request: Request, employee: Optional[Employee], user: User) -> Document:
    """Генерира бланка за назначаване на персонал"""
    doc = Document()
    
    # Настройки
    section = doc.sections[0]
    section.top_margin = Cm(2)
    section.bottom_margin = Cm(2)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2)
    
    # Данни
    details = json.loads(request.hiring_details) if request.hiring_details else {}
    
    # Входящ номер (горе вляво)
    header_p = doc.add_paragraph()
    run = header_p.add_run(f"Вх.№ {request.id}    от {format_date(request.submitted_date)}")
    run.font.size = Pt(10)
    run = header_p.add_run("\n(Попълва се служебно при получаване в ЧР)")
    run.font.size = Pt(8)
    run.italic = True
    
    # ДО (вдясно)
    to_p = doc.add_paragraph()
    to_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = to_p.add_run("ДО\nИЗПЪЛНИТЕЛНИЯ ДИРЕКТОР\nНА \"РАЙКОМЕРС КОНСТРУКЦИБУЛ\" ЕАД\nГР. СОФИЯ")
    run.font.size = Pt(10)
    
    doc.add_paragraph()
    
    # Заглавие
    title = doc.add_paragraph()
    title_run = title.add_run("Заявка за назначаване на персонал")
    title_run.bold = True
    title_run.font.size = Pt(14)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph()
    
    # От
    from_p = doc.add_paragraph()
    from_p.add_run(f"От: {user.full_name}")
    from_p.paragraph_format.space_after = Pt(6)
    
    # Направление/отдел
    dept_p = doc.add_paragraph()
    dept_p.add_run(f"Направление/отдел: {user.department or '_' * 50}")
    dept_p.paragraph_format.space_after = Pt(12)
    
    # Име на назначаваня
    name_p = doc.add_paragraph()
    name_p.add_run(f"Име, презиме, фамилия на назначаваня: {details.get('candidate_name', '_' * 40)}")
    name_p.paragraph_format.space_after = Pt(6)
    
    # ЕГН
    if details.get('candidate_egn'):
        egn_p = doc.add_paragraph()
        egn_p.add_run(f"ЕГН: {details.get('candidate_egn')}")
        egn_p.paragraph_format.space_after = Pt(6)
    
    # Позиция/длъжност
    pos_p = doc.add_paragraph()
    pos_p.add_run(f"Позиция/длъжност: {request.position or '_' * 50}")
    pos_p.paragraph_format.space_after = Pt(6)
    
    # МПС/ПСМ
    vehicle_p = doc.add_paragraph()
    manages_vehicles = details.get('manages_vehicles', False)
    checkbox = "☑" if manages_vehicles else "☐"
    vehicle_p.add_run(f"Лицето ще управлява МПС {checkbox} и/или ПСМ {checkbox}")
    vehicle_p.paragraph_format.space_after = Pt(12)
    
    # Причина
    reason_p = doc.add_paragraph()
    reason_p.add_run("Причина:").bold = True
    reason_p.paragraph_format.space_after = Pt(6)
    
    # Checkboxes за причини
    reason_type = details.get('reason_type', 'new_position')
    reasons = {
        'new_position': '☑ Нова позиция (приложена длъжностна характеристика и предложение за заплащане)',
        'replacement': '☐ По заместване (предложение за заплащане)',
        'vacant': '☐ Незаета позиция (предложение за заплащане)',
        'additional': '☐ Допълнителна бройка към съществуваща позиция'
    }
    
    for key, text in reasons.items():
        if key == reason_type:
            doc.add_paragraph(text.replace('☐', '☑'))
        else:
            doc.add_paragraph(text.replace('☑', '☐'))
        doc.add_paragraph("       ☐ Основно възнаграждение    ☐ Брутно възнаграждение    ☐ Нетно възнаграждение")
        if key != 'additional':
            doc.add_paragraph()
    
    doc.add_paragraph()
    
    # Срок (вид) на договора
    contract_p = doc.add_paragraph()
    contract_p.add_run("Срок (вид) на договора (моля посочете):").bold = True
    contract_type = details.get('contract_type', 'permanent')
    
    contracts = {
        'permanent': '☐ Безсрочен трудов договор',
        'fixed_term': '☐ Срочен трудов договор',
        'project': '☐ Срочен до завършване на определена работа: '
    }
    
    for key, text in contracts.items():
        if key == contract_type:
            if key == 'project':
                project_name = details.get('project_name', '_' * 30)
                doc.add_paragraph(text.replace('☐', '☑') + project_name)
            else:
                doc.add_paragraph(text.replace('☐', '☑'))
        else:
            if key == 'project':
                doc.add_paragraph(text + '_' * 30)
            else:
                doc.add_paragraph(text)
    
    probation = details.get('probation_period', False)
    prob_checkbox = "☑" if probation else "☐"
    doc.add_paragraph(f"{prob_checkbox} Със срок на изпитване          {'(име на проекта)':>60}")
    
    doc.add_paragraph()
    
    # Таблица с WS данни
    table = doc.add_table(rows=3, cols=2)
    table.style = 'Table Grid'
    add_table_border(table)
    
    table.rows[0].cells[0].text = "WS Ниво"
    table.rows[0].cells[1].text = details.get('ws_level', '')
    table.rows[1].cells[0].text = "WS Коефициент"
    table.rows[1].cells[1].text = details.get('ws_coefficient', '')
    table.rows[2].cells[0].text = "Разряд (надница)"
    table.rows[2].cells[1].text = str(details.get('daily_rate', '')) if details.get('daily_rate') else ""
    
    doc.add_paragraph()
    
    # Предложение за дата
    date_p = doc.add_paragraph()
    date_p.add_run(f"Предложение за дата на първи работен ден: {format_date(request.effective_date) if request.effective_date else '_' * 20}")
    
    doc.add_paragraph()
    
    # Възнаграждение (ако има)
    if details.get('base_salary') or details.get('gross_salary') or details.get('net_salary') or details.get('additional_salary'):
        salary_p = doc.add_paragraph()
        salary_p.add_run("Възнаграждение:").bold = True
        
        if details.get('base_salary'):
            doc.add_paragraph(f"  • Основна заплата: {details.get('base_salary')} лв.")
        if details.get('gross_salary'):
            doc.add_paragraph(f"  • Брутно възнаграждение: {details.get('gross_salary')} лв.")
        if details.get('net_salary'):
            doc.add_paragraph(f"  • Нетно възнаграждение: {details.get('net_salary')} лв.")
        if details.get('additional_salary'):
            doc.add_paragraph(f"  • Допълнително възнаграждение: {details.get('additional_salary')} лв.")
        
        doc.add_paragraph()
    
    # ИТ техника (ако има)
    if details.get('it_equipment'):
        it_p = doc.add_paragraph()
        it_p.add_run("ИТ оборудване: ").bold = True
        it_p.add_run(details.get('it_equipment'))
        doc.add_paragraph()
    
    # Кандидатът е препоръчан от
    rec_p = doc.add_paragraph()
    rec_p.add_run(f"Кандидатът е препоръчан от: {details.get('recommended_by', '_' * 50)}")
    
    # Забележки
    if request.notes:
        doc.add_paragraph()
        notes_p = doc.add_paragraph()
        notes_p.add_run("Забележки: ").bold = True
        notes_p.add_run(request.notes)
    
    # Подпис и дата
    doc.add_paragraph()
    doc.add_paragraph()
    doc.add_paragraph()
    
    sig_p = doc.add_paragraph()
    sig_p.add_run(f"Заявител: {user.full_name}")
    doc.add_paragraph()
    doc.add_paragraph("_" * 30)
    doc.add_paragraph("        (подпис)")
    
    return doc


def generate_termination_form(request: Request, employee: Optional[Employee], user: User) -> Document:
    """Генерира бланка за прекратяване"""
    doc = Document()
    
    # Настройки
    section = doc.sections[0]
    section.top_margin = Cm(2)
    section.bottom_margin = Cm(2)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2)
    
    # Данни
    details = json.loads(request.termination_details) if request.termination_details else {}
    
    # Хедър
    header = doc.add_paragraph()
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = header.add_run(f"Вх. № {request.id} от {format_date(request.submitted_date)}")
    run.font.size = Pt(10)
    
    doc.add_paragraph()
    
    # Заглавие
    title = doc.add_paragraph()
    title_run = title.add_run("ПРЕДЛОЖЕНИЕ ЗА ПРЕКРАТЯВАНЕ НА ТРУДОВ ДОГОВОР")
    title_run.bold = True
    title_run.font.size = Pt(16)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph()
    
    # От
    from_p = doc.add_paragraph()
    from_p.add_run("От: ").bold = True
    from_p.add_run(f"{user.full_name} - Директор {user.department or ''}")
    
    doc.add_paragraph()
    
    # Таблица със служител за прекратяване
    table = doc.add_table(rows=0, cols=2)
    table.style = 'Table Grid'
    add_table_border(table)
    
    # Име
    row = table.add_row()
    row.cells[0].text = "СЛУЖИТЕЛ:"
    row.cells[0].paragraphs[0].runs[0].bold = True
    if employee:
        row.cells[1].text = employee.full_name
    else:
        row.cells[1].text = "Не е посочен"
    
    # Длъжност
    row = table.add_row()
    row.cells[0].text = "ДЛЪЖНОСТ:"
    row.cells[0].paragraphs[0].runs[0].bold = True
    if employee:
        row.cells[1].text = employee.position or 'Не е посочена'
    else:
        row.cells[1].text = request.position or 'Не е посочена'
    
    # Направление
    row = table.add_row()
    row.cells[0].text = "НАПРАВЛЕНИЕ:"
    row.cells[0].paragraphs[0].runs[0].bold = True
    if employee and employee.department:
        row.cells[1].text = employee.department
    elif request.department:
        row.cells[1].text = request.department
    else:
        row.cells[1].text = 'Не е посочено'
    
    # Дата на прекратяване
    if request.effective_date:
        row = table.add_row()
        row.cells[0].text = "СЧИТАНО ОТ:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = format_date(request.effective_date)
    
    for row in table.rows:
        row.cells[0].width = Cm(6)
        row.cells[1].width = Cm(10)
    
    doc.add_paragraph()
    
    # Правно основание
    doc.add_paragraph().add_run("ПРАВНО ОСНОВАНИЕ:").bold = True
    legal_basis = details.get('legal_basis', 'чл. 71, ал. 1 от КТ')
    legal_para = doc.add_paragraph(legal_basis)
    legal_para.paragraph_format.left_indent = Cm(0.5)
    
    # Причина (ако има)
    if details.get('reason'):
        doc.add_paragraph()
        doc.add_paragraph().add_run("ПРИЧИНА:").bold = True
        reason_para = doc.add_paragraph(details['reason'])
        reason_para.paragraph_format.left_indent = Cm(0.5)
    
    # Забележки
    if request.notes:
        doc.add_paragraph()
        doc.add_paragraph().add_run("ЗАБЕЛЕЖКИ:").bold = True
        notes_para = doc.add_paragraph(request.notes)
        notes_para.paragraph_format.left_indent = Cm(0.5)
    
    # Подписи
    doc.add_paragraph()
    doc.add_paragraph()
    
    signature_table = doc.add_table(rows=1, cols=2)
    signature_table.rows[0].cells[0].text = f"Заявител: {user.full_name}\n\n_______________________\n        (подпис)"
    signature_table.rows[0].cells[1].text = f"Дата: {format_date(request.submitted_date)}"
    
    return doc


def generate_change_form(request: Request, employee: Optional[Employee], user: User) -> Document:
    """Генерира бланка за промяна"""
    doc = Document()
    
    # Настройки
    section = doc.sections[0]
    section.top_margin = Cm(2)
    section.bottom_margin = Cm(2)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2)
    
    # Данни
    details = json.loads(request.change_details) if request.change_details else {}
    
    # Хедър
    header = doc.add_paragraph()
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = header.add_run(f"Вх. № {request.id} от {format_date(request.submitted_date)}")
    run.font.size = Pt(10)
    
    doc.add_paragraph()
    
    # Заглавие
    title = doc.add_paragraph()
    title_run = title.add_run("ПРЕДЛОЖЕНИЕ ЗА ПРОМЯНА")
    title_run.bold = True
    title_run.font.size = Pt(16)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph()
    
    # От
    from_p = doc.add_paragraph()
    from_p.add_run("От: ").bold = True
    from_p.add_run(f"{user.full_name} - Директор {user.department or ''}")
    
    doc.add_paragraph()
    
    # На (служител)
    to_p = doc.add_paragraph()
    to_p.add_run("На: ").bold = True
    if employee:
        to_p.add_run(f"{employee.full_name} - {employee.position or 'Не е посочена длъжност'}")
    else:
        to_p.add_run("Не е посочен служител")
    
    doc.add_paragraph()
    
    # Таблица с промени
    doc.add_paragraph().add_run("УСЛОВИЯ ПО ПРЕДЛОЖЕНИЕТО ЗА ПРОМЯНА:").bold = True
    
    table = doc.add_table(rows=0, cols=2)
    table.style = 'Table Grid'
    add_table_border(table)
    
    # Тип промяна
    change_type_labels = {
        'salary': 'Основна заплата',
        'ws_level': 'WS Ниво',
        'ws_coefficient': 'WS Коефициент',
        'grade': 'Разряд',
        'position': 'Длъжност',
        'probation': 'Изпитателен срок',
        'transfer': 'Преназначаване',
        'additional_agreement': 'Допълнително споразумение'
    }
    
    change_type = details.get('change_type', '')
    row = table.add_row()
    row.cells[0].text = "ТИП ПРОМЯНА:"
    row.cells[0].paragraphs[0].runs[0].bold = True
    row.cells[1].text = change_type_labels.get(change_type, change_type)
    
    # Стара стойност (ако има)
    if details.get('old_value'):
        row = table.add_row()
        row.cells[0].text = "СТАРА СТОЙНОСТ:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        old_value = details['old_value']
        if change_type == 'salary':
            row.cells[1].text = f"{old_value} лв."
        else:
            row.cells[1].text = old_value
    
    # Нова стойност
    row = table.add_row()
    row.cells[0].text = "НОВА СТОЙНОСТ:"
    row.cells[0].paragraphs[0].runs[0].bold = True
    new_value = details.get('new_value', 'Не е посочена')
    if change_type in ['salary', 'ws_coefficient']:
        row.cells[1].text = f"{new_value} лв." if change_type == 'salary' else new_value
    else:
        row.cells[1].text = new_value
    
    # Ново направление (при трансфер)
    if details.get('new_department'):
        row = table.add_row()
        row.cells[0].text = "НОВО НАПРАВЛЕНИЕ/ОТДЕЛ:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = details['new_department']
    
    # Дата на влизане в сила
    if request.effective_date:
        row = table.add_row()
        row.cells[0].text = "ВЛИЗА В СИЛА ОТ:"
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].text = format_date(request.effective_date)
    
    for row in table.rows:
        row.cells[0].width = Cm(6)
        row.cells[1].width = Cm(10)
    
    # Забележки
    if request.notes:
        doc.add_paragraph()
        doc.add_paragraph().add_run("ЗАБЕЛЕЖКИ:").bold = True
        notes_para = doc.add_paragraph(request.notes)
        notes_para.paragraph_format.left_indent = Cm(0.5)
    
    # Подписи
    doc.add_paragraph()
    doc.add_paragraph()
    
    signature_table = doc.add_table(rows=1, cols=2)
    signature_table.rows[0].cells[0].text = f"Заявител: {user.full_name}\n\n_______________________\n        (подпис)"
    signature_table.rows[0].cells[1].text = f"Дата: {format_date(request.submitted_date)}"
    
    return doc


def generate_form(request: Request, employee: Optional[Employee], user: User) -> Document:
    """Генерира подходяща бланка в зависимост от типа заявка"""
    if request.request_type == 'recruitment':
        return generate_recruitment_form(request, employee, user)
    elif request.request_type == 'hiring':
        return generate_hiring_form(request, employee, user)
    elif request.request_type == 'termination':
        return generate_termination_form(request, employee, user)
    elif request.request_type == 'change':
        return generate_change_form(request, employee, user)
    else:
        raise ValueError(f"Неподдържан тип заявка: {request.request_type}")
