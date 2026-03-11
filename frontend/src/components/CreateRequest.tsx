import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'

type RequestType = 'recruitment' | 'hiring' | 'termination' | 'change'

interface Employee {
  id: number
  full_name: string
  egn?: string
  position?: string
  department?: string
  base_salary: number
  daily_rate: number
  daily_rate_sofia?: number
  daily_rate_province?: number
  dtb_allowance?: number
  hire_date?: string
}

interface Position {
  id: number
  title: string
  department?: string
}

export default function CreateRequest() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  const viewId = searchParams.get('view')
  const isReadOnly = !!viewId
  const requestId = editId || viewId
  const [requestType, setRequestType] = useState<RequestType>('recruitment')
  const [loading, setLoading] = useState(false)
  const [loadingRequest, setLoadingRequest] = useState(false)
  const [error, setError] = useState('')

  // Fetch employees
  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ['employees'],
    queryFn: async () => {
      const response = await api.get('/employees')
      return response.data
    },
  })

  // Fetch positions
  const { data: positions = [] } = useQuery<Position[]>({
    queryKey: ['positions'],
    queryFn: async () => {
      const response = await api.get('/positions')
      return response.data
    },
  })

  const [formData, setFormData] = useState({
    employee_id: '',
    position: '',
    department: user?.department || '',
    effective_date: '',
    notes: '',
    // Recruitment specific
    position_type: 'existing', // existing/new - дали е съществуваща или нова длъжност
    new_position_title: '', // име на нова длъжност
    new_position_description: '', // описание на нова длъжност
    num_positions: '1',
    employment_type: 'permanent', // временна/постоянна
    contract_type_recruitment: 'employment', // employment=трудов, civil=граждански
    other_specifics: '', // други специфики (само за граждански договор)
    is_production_position: false, // производствена позиция или не
    net_salary: '', // нетно възнаграждение (за щатни)
    salary_increase_after_probation: 'none', // none/5/10 - увеличение след изпитателен срок
    daily_rate_province: '', // надница провинция (за производство)
    daily_rate_sofia: '', // надница софия (за производство)
    dtb_allowance: '', // добавка трудова безопасност (за производство)
    i_will_sort_applications: false, // аз ще сортирам кандидатурите
    hr_initial_interview: false, // желая първоначално интервю от ЧР
    // Старите полета ги запазвам за обратна съвместимост но не ги визуализирам
    requirements: '',
    hierarchy_level: 'specialist',
    reports_to_position: '',
    education: '',
    experience: '',
    key_competencies: '',
    language_skills: '',
    computer_skills: '',
    probation_period_recruitment: false,
    starting_salary: '',
    salary_after_probation: '',
    social_benefits: '',
    publish_announcement: false,
    cv_screening_by: '',
    interview_conducted_by: 'hr',
    // Hiring specific
    candidate_name: '',
    candidate_egn: '',
    candidate_attachment: null as File | null, // прикачен документ (лична карта и др.)
    position_type_hiring: 'existing', // existing/new - дали е съществуваща или нова длъжност
    new_position_title_hiring: '', // име на нова длъжност
    new_position_description_hiring: '', // описание на нова длъжност
    is_production_position_hiring: false, // производствена позиция или не
    net_salary_hiring: '', // нетно възнаграждение (за щатни позиции)
    daily_rate_province_hiring: '', // надница провинция (за производство)
    daily_rate_sofia_hiring: '', // надница софия (за производство)
    dtb_allowance_hiring: '', // добавка трудова безопасност (за производство)
    it_equipment_computer: false, // ИТ техника - компютър
    it_equipment_laptop: false, // ИТ техника - лаптоп
    it_equipment_phone: false, // ИТ техника - телефон
    manages_vehicles: false,
    contract_type: 'permanent',
    project_name: '',
    recommended_by: '',
    // Запазвам старите полета за обратна съвместимост при редакция
    base_salary: '',
    gross_salary: '',
    additional_salary: '',
    daily_rate: '',
    it_equipment: '',
    reason_type: 'new_position',
    probation_period: false,
    ws_level: '',
    ws_coefficient: '',
    // Termination specific
    termination_basis: 'mutual_agreement', // по взаимно съгласие, в изпитателен срок, по искане на работодателя
    termination_reason: '',
    // Запазваме старото поле за обратна съвместимост
    legal_basis: 'чл. 71, ал. 1 от КТ',
    // Change specific - множествен избор с checkboxes
    change_salary: false, // Щатна заплата
    change_daily_rate: false, // Надница
    change_position: false, // Длъжност
    change_transfer: false, // Преназначаване в друг отдел
    change_additional: false, // Заповед/ДС за допълнителни дейности
    // Полета за промени
    new_net_salary: '', // нова нетна заплата (щатна)
    new_daily_rate_sofia: '', // нова надница София
    new_daily_rate_province: '', // нова надница провинция
    new_position_type_change: 'existing', // existing/new - за change форма
    transfer_new_department: '', // ново направление
    transfer_change_position: false, // checkbox дали се променя и длъжността
    transfer_new_position: '', // нова длъжност при преназначаване
    additional_description: '', // описание на промяната (заповед/ДС)
    additional_amount: '', // стойност на заповедта
    additional_deadline: '', // краен срок (незадължително)
    // Данни на избрания служител за показване
    selected_employee_data: {
      hire_date: '',
      current_salary: '',
      daily_rate_sofia: '',
      daily_rate_province: '',
      dtb_allowance: '',
      position: '',
      is_production: false,
    },
    // Запазваме старите полета за обратна съвместимост
    change_type: 'salary',
    new_value: '',
    old_value: '',
    new_department: '',
  })

  // Load existing request for editing
  useEffect(() => {
    if (requestId) {
      const loadRequest = async () => {
        setLoadingRequest(true)
        try {
          const response = await api.get(`/requests/${requestId}`)
          const request = response.data
          
          setRequestType(request.request_type)
          
          // Set basic fields
          setFormData(prev => ({
            ...prev,
            employee_id: request.employee_id?.toString() || '',
            position: request.position || '',
            department: request.department || '',
            effective_date: request.effective_date ? request.effective_date.split('T')[0] : '',
            notes: request.notes || '',
          }))
          
          // Load type-specific details
          if (request.request_type === 'recruitment' && request.recruitment_details) {
            const details = JSON.parse(request.recruitment_details)
            setFormData(prev => ({
              ...prev,
              position_type: details.position_type || 'existing',
              new_position_title: details.new_position_title || '',
              new_position_description: details.new_position_description || '',
              num_positions: details.num_positions?.toString() || '1',
              employment_type: details.employment_type || 'permanent',
              contract_type_recruitment: details.contract_type_recruitment || 'employment',
              other_specifics: details.other_specifics || '',
              is_production_position: details.is_production_position || false,
              net_salary: details.net_salary?.toString() || '',
              salary_increase_after_probation: details.salary_increase_after_probation || 'none',
              daily_rate_province: details.daily_rate_province?.toString() || '',
              daily_rate_sofia: details.daily_rate_sofia?.toString() || '',
              dtb_allowance: details.dtb_allowance?.toString() || '',
              i_will_sort_applications: details.i_will_sort_applications || false,
              hr_initial_interview: details.hr_initial_interview || false,
              // Старите полета
              requirements: details.requirements || '',
              hierarchy_level: details.hierarchy_level || 'specialist',
              reports_to_position: details.reports_to_position || '',
              education: details.education || '',
              experience: details.experience || '',
              key_competencies: details.key_competencies || '',
              language_skills: details.language_skills || '',
              computer_skills: details.computer_skills || '',
              probation_period_recruitment: details.probation_period_recruitment || false,
              starting_salary: details.starting_salary?.toString() || '',
              salary_after_probation: details.salary_after_probation?.toString() || '',
              social_benefits: details.social_benefits || '',
              publish_announcement: details.publish_announcement || false,
              cv_screening_by: details.cv_screening_by || '',
              interview_conducted_by: details.interview_conducted_by || 'hr',
            }))
          } else if (request.request_type === 'hiring' && request.hiring_details) {
            const details = JSON.parse(request.hiring_details)
            setFormData(prev => ({
              ...prev,
              candidate_name: details.candidate_name || '',
              candidate_egn: details.candidate_egn || '',
              position_type_hiring: details.position_type_hiring || 'existing',
              new_position_title_hiring: details.new_position_title_hiring || '',
              new_position_description_hiring: details.new_position_description_hiring || '',
              is_production_position_hiring: details.is_production_position_hiring || false,
              net_salary_hiring: details.net_salary_hiring?.toString() || '',
              daily_rate_province_hiring: details.daily_rate_province_hiring?.toString() || '',
              daily_rate_sofia_hiring: details.daily_rate_sofia_hiring?.toString() || '',
              dtb_allowance_hiring: details.dtb_allowance_hiring?.toString() || '',
              it_equipment_computer: details.it_equipment_computer || false,
              it_equipment_laptop: details.it_equipment_laptop || false,
              it_equipment_phone: details.it_equipment_phone || false,
              manages_vehicles: details.manages_vehicles || false,
              contract_type: details.contract_type || 'permanent',
              project_name: details.project_name || '',
              recommended_by: details.recommended_by || '',
              // Обратна съвместимост със стари полета
              base_salary: details.base_salary?.toString() || details.net_salary_hiring?.toString() || '',
              gross_salary: details.gross_salary?.toString() || '',
              additional_salary: details.additional_salary?.toString() || '',
              daily_rate: details.daily_rate?.toString() || '',
              it_equipment: details.it_equipment || '',
              reason_type: details.reason_type || 'new_position',
              probation_period: details.probation_period || false,
              ws_level: details.ws_level || '',
              ws_coefficient: details.ws_coefficient || '',
            }))
          } else if (request.request_type === 'termination' && request.termination_details) {
            const details = JSON.parse(request.termination_details)
            setFormData(prev => ({
              ...prev,
              termination_basis: details.termination_basis || 'mutual_agreement',
              termination_reason: details.reason || '',
              // Обратна съвместимост
              legal_basis: details.legal_basis || 'чл. 71, ал. 1 от КТ',
            }))
          } else if (request.request_type === 'change' && request.change_details) {
            const details = JSON.parse(request.change_details)
            setFormData(prev => ({
              ...prev,
              // Нови полета
              change_salary: details.change_salary || false,
              change_daily_rate: details.change_daily_rate || false,
              change_position: details.change_position || false,
              change_transfer: details.change_transfer || false,
              change_additional: details.change_additional || false,
              new_net_salary: details.new_net_salary?.toString() || '',
              new_daily_rate_sofia: details.new_daily_rate_sofia?.toString() || '',
              new_daily_rate_province: details.new_daily_rate_province?.toString() || '',
              new_position_type_change: details.new_position_type_change || 'existing',
              new_position_title: details.new_position_title || '',
              new_position_description: details.new_position_description || '',
              transfer_new_department: details.transfer_new_department || '',
              transfer_change_position: details.transfer_change_position || false,
              transfer_new_position: details.transfer_new_position || '',
              additional_description: details.additional_description || '',
              additional_amount: details.additional_amount?.toString() || '',
              additional_deadline: details.additional_deadline || '',
              // Обратна съвместимост със стари заявки
              change_type: details.change_type || 'salary',
              new_value: details.new_value || '',
              old_value: details.old_value || '',
              new_department: details.new_department || '',
            }))
          }
        } catch (err) {
          console.error('Error loading request:', err)
          setError('Грешка при зареждане на заявката')
        } finally {
          setLoadingRequest(false)
        }
      }
      
      loadRequest()
    }
  }, [editId, requestId])

  // Автоматично задаване на дата за change заявка (първи работен ден на следващия месец)
  useEffect(() => {
    if (requestType === 'change' && !editId && !formData.effective_date) {
      const firstWorkingDay = getFirstWorkingDayNextMonth()
      updateFormData('effective_date', firstWorkingDay)
    }
  }, [requestType, editId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isReadOnly) {
      return
    }
    setError('')
    setLoading(true)

    try {
      const payload: any = {
        request_type: requestType,
        department: formData.department,
        position: formData.position,
        effective_date: formData.effective_date || null,
        notes: formData.notes,
      }

      if (formData.employee_id) {
        payload.employee_id = parseInt(formData.employee_id)
      }

      // Add type-specific data
      if (requestType === 'recruitment') {
        payload.recruitment_details = JSON.stringify({
          position_type: formData.position_type,
          new_position_title: formData.new_position_title,
          new_position_description: formData.new_position_description,
          num_positions: parseInt(formData.num_positions),
          employment_type: formData.employment_type,
          contract_type_recruitment: formData.contract_type_recruitment,
          other_specifics: formData.other_specifics,
          is_production_position: formData.is_production_position,
          net_salary: parseFloat(formData.net_salary) || 0,
          salary_increase_after_probation: formData.salary_increase_after_probation,
          daily_rate_province: parseFloat(formData.daily_rate_province) || 0,
          daily_rate_sofia: parseFloat(formData.daily_rate_sofia) || 0,
          dtb_allowance: parseFloat(formData.dtb_allowance) || 0,
          i_will_sort_applications: formData.i_will_sort_applications,
          hr_initial_interview: formData.hr_initial_interview,
          // Запазваме старите полета за обратна съвместимост
          requirements: formData.requirements,
          hierarchy_level: formData.hierarchy_level,
          reports_to_position: formData.reports_to_position,
          education: formData.education,
          experience: formData.experience,
          key_competencies: formData.key_competencies,
          language_skills: formData.language_skills,
          computer_skills: formData.computer_skills,
          probation_period_recruitment: formData.probation_period_recruitment,
          starting_salary: parseFloat(formData.starting_salary) || 0,
          salary_after_probation: parseFloat(formData.salary_after_probation) || 0,
          social_benefits: formData.social_benefits,
          publish_announcement: formData.publish_announcement,
          cv_screening_by: formData.cv_screening_by,
          interview_conducted_by: formData.interview_conducted_by,
        })
      } else if (requestType === 'hiring') {
        payload.hiring_details = JSON.stringify({
          candidate_name: formData.candidate_name,
          candidate_egn: formData.candidate_egn,
          position_type_hiring: formData.position_type_hiring,
          new_position_title_hiring: formData.new_position_title_hiring,
          new_position_description_hiring: formData.new_position_description_hiring,
          is_production_position_hiring: formData.is_production_position_hiring,
          net_salary_hiring: parseFloat(formData.net_salary_hiring) || 0,
          daily_rate_province_hiring: parseFloat(formData.daily_rate_province_hiring) || 0,
          daily_rate_sofia_hiring: parseFloat(formData.daily_rate_sofia_hiring) || 0,
          dtb_allowance_hiring: parseFloat(formData.dtb_allowance_hiring) || 0,
          it_equipment_computer: formData.it_equipment_computer,
          it_equipment_laptop: formData.it_equipment_laptop,
          it_equipment_phone: formData.it_equipment_phone,
          manages_vehicles: formData.manages_vehicles,
          contract_type: formData.contract_type,
          project_name: formData.project_name,
          recommended_by: formData.recommended_by,
        })
      } else if (requestType === 'termination') {
        payload.termination_details = JSON.stringify({
          termination_basis: formData.termination_basis,
          reason: formData.termination_reason,
        })
      } else if (requestType === 'change') {
        payload.change_details = JSON.stringify({
          // Нови полета с checkbox избор
          change_salary: formData.change_salary,
          change_daily_rate: formData.change_daily_rate,
          change_position: formData.change_position,
          change_transfer: formData.change_transfer,
          change_additional: formData.change_additional,
          new_net_salary: parseFloat(formData.new_net_salary) || 0,
          new_daily_rate_sofia: parseFloat(formData.new_daily_rate_sofia) || 0,
          new_daily_rate_province: parseFloat(formData.new_daily_rate_province) || 0,
          new_position_type_change: formData.new_position_type_change,
          new_position_title: formData.new_position_title,
          new_position_description: formData.new_position_description,
          transfer_new_department: formData.transfer_new_department,
          transfer_change_position: formData.transfer_change_position,
          transfer_new_position: formData.transfer_new_position,
          additional_description: formData.additional_description,
          additional_amount: parseFloat(formData.additional_amount) || 0,
          additional_deadline: formData.additional_deadline,
          // Обратна съвместимост
          change_type: formData.change_type,
          new_value: formData.new_value,
          old_value: formData.old_value,
          new_department: formData.new_department,
        })
      }

      if (editId) {
        // Update existing request
        await api.put(`/requests/${editId}`, payload)
      } else {
        // Create new request
        await api.post('/requests', payload)
      }
      navigate('/')
    } catch (err: any) {
      setError(err.response?.data?.detail || `Грешка при ${editId ? 'актуализиране' : 'създаване'} на заявка`)
    } finally {
      setLoading(false)
    }
  }

  const updateFormData = (field: string, value: string | boolean | File | null | any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // Специална функция за промяна на служител при прекратяване и промяна
  const handleEmployeeChange = (employeeId: string) => {
    updateFormData('employee_id', employeeId)
    
    // При прекратяване или промяна, автоматично попълваме направлението и длъжността
    if ((requestType === 'termination' || requestType === 'change') && employeeId) {
      const employee = employees.find(emp => emp.id === parseInt(employeeId))
      if (employee) {
        if (employee.department) {
          updateFormData('department', employee.department)
        }
        if (employee.position) {
          updateFormData('position', employee.position)
        }
        
        // При change заявка, зареждаме всички данни на служителя за показване
        if (requestType === 'change') {
          const hasProduction = (employee.daily_rate_sofia && employee.daily_rate_sofia > 0) || 
                                 (employee.daily_rate_province && employee.daily_rate_province > 0)
          
          updateFormData('selected_employee_data', {
            hire_date: employee.hire_date || '',
            current_salary: employee.base_salary?.toString() || '',
            daily_rate_sofia: employee.daily_rate_sofia?.toString() || '',
            daily_rate_province: employee.daily_rate_province?.toString() || '',
            dtb_allowance: employee.dtb_allowance?.toString() || '',
            position: employee.position || '',
            is_production: hasProduction,
          })
        }
      }
    }
  }

  // Специална функция за промяна на длъжност при подбор и назначаване
  const handlePositionChange = (positionTitle: string) => {
    updateFormData('position', positionTitle)
    
    // При подбор или назначаване, автоматично попълваме направлението от длъжността
    if ((requestType === 'recruitment' || requestType === 'hiring') && positionTitle) {
      const position = positions.find(pos => pos.title === positionTitle)
      if (position && position.department) {
        updateFormData('department', position.department)
      }
    }
  }

  // Функция за изчисляване на минимална дата за назначаване (2 работни дни напред)
  const getMinimumHiringDate = (): string => {
    const today = new Date()
    let workingDaysAdded = 0
    let currentDate = new Date(today)
    
    while (workingDaysAdded < 2) {
      currentDate.setDate(currentDate.getDate() + 1)
      const dayOfWeek = currentDate.getDay()
      // Ако не е събота (6) или неделя (0), брои като работен ден
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        workingDaysAdded++
      }
    }
    
    return currentDate.toISOString().split('T')[0]
  }

  // Функция за валидация дали датата е работен ден
  const isWorkingDay = (dateString: string): boolean => {
    const date = new Date(dateString)
    const dayOfWeek = date.getDay()
    return dayOfWeek !== 0 && dayOfWeek !== 6
  }

  // Функция за изчисляване на първия работен ден на следващия месец
  const getFirstWorkingDayNextMonth = (): string => {
    const today = new Date()
    // Вземаме първия ден на следващия месец
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1)
    
    // Ако е почивен ден, намираме следващия работен ден
    while (nextMonth.getDay() === 0 || nextMonth.getDay() === 6) {
      nextMonth.setDate(nextMonth.getDate() + 1)
    }
    
    return nextMonth.toISOString().split('T')[0]
  }

  return (
    <div className="card">
      <h2>{isReadOnly ? 'Преглед на заявка' : (editId ? 'Редакция на заявка' : 'Нова заявка')}</h2>

      {error && <div className="error-message">{error}</div>}

      {isReadOnly && (
        <div className="info-message">Това е преглед на заявката. Не могат да се правят промени.</div>
      )}
      
      {loadingRequest && <div className="loading">Зареждане на заявка...</div>}
      
      {!loadingRequest && (
        <form onSubmit={handleSubmit}>
          <fieldset disabled={isReadOnly} style={{ border: 'none', padding: 0, margin: 0 }}>
          <div className="form-group">
            <label className="form-label">Тип заявка *</label>
            <select
              className="form-select"
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as RequestType)}
              disabled={!!editId || isReadOnly}
              required
            >
            <option value="recruitment">Подбор (Интервюта)</option>
            <option value="hiring">Назначаване</option>
            <option value="termination">Прекратяване</option>
            <option value="change">Промяна на възнаграждение/длъжност</option>
          </select>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Направление</label>
            <input
              type="text"
              className="form-input"
              value={formData.department}
              onChange={(e) => updateFormData('department', e.target.value)}
              readOnly={user?.role === 'director' || requestType === 'termination' || requestType === 'change' || requestType === 'recruitment' || requestType === 'hiring'}
            />
          </div>

          {requestType !== 'recruitment' && (
            <div className="form-group">
              <label className="form-label">
                {requestType === 'hiring' ? 'Първи работен ден *' : 'Дата на влизане в сила *'}
              </label>
              <input
                type="date"
                className="form-input"
                value={formData.effective_date}
                onChange={(e) => {
                  const selectedDate = e.target.value
                  if (requestType === 'hiring' || requestType === 'termination') {
                    // Валидация за работен ден
                    if (!isWorkingDay(selectedDate)) {
                      alert(requestType === 'hiring' 
                        ? 'Първият работен ден не може да бъде почивен ден (събота или неделя)!'
                        : 'Датата не може да бъде почивен ден (събота или неделя)!')
                      return
                    }
                    // Допълнителна валидация за минимум 2 работни дни напред само за hiring
                    if (requestType === 'hiring') {
                      const minDate = getMinimumHiringDate()
                      if (selectedDate < minDate) {
                        alert(`Първият работен ден не може да бъде преди ${minDate}. Необходими са минимум 2 работни дни за обработка на данните.`)
                        return
                      }
                    }
                  }
                  updateFormData('effective_date', selectedDate)
                }}
                min={requestType === 'hiring' ? getMinimumHiringDate() : undefined}
                required
              />
              {requestType === 'hiring' && (
                <small style={{ color: '#666', marginTop: '4px', display: 'block' }}>
                  Минимум 2 работни дни за обработка. Не може да бъде почивен ден.
                </small>
              )}
              {requestType === 'termination' && (
                <small style={{ color: '#666', marginTop: '4px', display: 'block' }}>
                  Не може да бъде почивен ден (събота или неделя).
                </small>
              )}
            </div>
          )}
        </div>

        {/* RECRUITMENT FORM */}
        {requestType === 'recruitment' && (
          <>
            <div className="form-group">
              <label className="form-label">Длъжност *</label>
              <select
                className="form-select"
                value={formData.position_type}
                onChange={(e) => {
                  updateFormData('position_type', e.target.value)
                  if (e.target.value === 'existing') {
                    updateFormData('new_position_title', '')
                    updateFormData('new_position_description', '')
                  } else {
                    updateFormData('position', '')
                  }
                }}
                required
              >
                <option value="existing">Изберете съществуваща длъжност</option>
                <option value="new">Нова длъжност</option>
              </select>
            </div>

            {formData.position_type === 'existing' ? (
              <div className="form-group">
                <label className="form-label">Изберете длъжност *</label>
                <select
                  className="form-select"
                  value={formData.position}
                  onChange={(e) => handlePositionChange(e.target.value)}
                  required
                >
                  <option value="">Изберете длъжност</option>
                  {positions
                    .filter(pos => user?.role === 'director' ? pos.department === user.department : true)
                    .map((pos) => (
                      <option key={pos.id} value={pos.title}>
                        {pos.title}
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">Наименование на длъжността *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.new_position_title}
                    onChange={(e) => {
                      updateFormData('new_position_title', e.target.value)
                      updateFormData('position', e.target.value)
                    }}
                    placeholder="Въведете наименование на новата длъжност..."
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Детайли за длъжността *</label>
                  <textarea
                    className="form-textarea"
                    value={formData.new_position_description}
                    onChange={(e) => updateFormData('new_position_description', e.target.value)}
                    placeholder="Опишете подробно длъжността, отговорностите и изискванията..."
                    rows={4}
                    required
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Брой позиции *</label>
              <input
                type="number"
                className="form-input"
                min="1"
                value={formData.num_positions}
                onChange={(e) => updateFormData('num_positions', e.target.value)}
                required
              />
              <small style={{ color: '#666', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                Моля посочете колко човека търсим за посочената позиция
              </small>
            </div>

            <h3 style={{ marginTop: '20px', marginBottom: '10px' }}>Условия на труд</h3>

            <div className="form-group">
              <label className="form-label">Тип заетост *</label>
              <select
                className="form-select"
                value={formData.employment_type}
                onChange={(e) => updateFormData('employment_type', e.target.value)}
                required
              >
                <option value="permanent">Постоянна</option>
                <option value="temporary">Временна</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Вид договор *</label>
              <div style={{ display: 'flex', gap: '20px', marginTop: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="contract_type_recruitment"
                    value="employment"
                    checked={formData.contract_type_recruitment === 'employment'}
                    onChange={(e) => updateFormData('contract_type_recruitment', e.target.value)}
                    style={{ marginRight: '8px' }}
                  />
                  Трудов договор
                </label>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="contract_type_recruitment"
                    value="civil"
                    checked={formData.contract_type_recruitment === 'civil'}
                    onChange={(e) => updateFormData('contract_type_recruitment', e.target.value)}
                    style={{ marginRight: '8px' }}
                  />
                  Граждански договор
                </label>
              </div>
            </div>

            {formData.contract_type_recruitment === 'civil' && (
              <div className="form-group">
                <label className="form-label">Други специфики</label>
                <textarea
                  className="form-textarea"
                  value={formData.other_specifics}
                  onChange={(e) => updateFormData('other_specifics', e.target.value)}
                  placeholder="Други специфични изисквания..."
                  rows={2}
                />
              </div>
            )}

            <h3 style={{ marginTop: '20px', marginBottom: '10px' }}>Възнаграждение</h3>

            <div className="form-group">
              <label className="form-label">Тип позиция *</label>
              <div style={{ display: 'flex', gap: '20px', marginTop: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="is_production_position"
                    value="office"
                    checked={!formData.is_production_position}
                    onChange={() => updateFormData('is_production_position', false)}
                    style={{ marginRight: '8px' }}
                  />
                  Щатна позиция
                </label>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="is_production_position"
                    value="production"
                    checked={formData.is_production_position}
                    onChange={() => updateFormData('is_production_position', true)}
                    style={{ marginRight: '8px' }}
                  />
                  Производствена позиция
                </label>
              </div>
            </div>

            {!formData.is_production_position ? (
              <>
                {/* Щатни позиции - нетно възнаграждение */}
                <div className="form-group">
                  <label className="form-label">Нетно възнаграждение</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    value={formData.net_salary}
                    onChange={(e) => updateFormData('net_salary', e.target.value)}
                    placeholder="Въведете нетно възнаграждение..."
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">След изпитателния период</label>
                  <select
                    className="form-select"
                    value={formData.salary_increase_after_probation}
                    onChange={(e) => updateFormData('salary_increase_after_probation', e.target.value)}
                  >
                    <option value="none">Без промяна</option>
                    <option value="5">5% увеличение</option>
                    <option value="10">10% увеличение</option>
                  </select>
                </div>
              </>
            ) : (
              <>
                {/* Производствени позиции - надници и ДТБ */}
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Твърда надница провинция</label>
                    <input
                      type="number"
                      className="form-input"
                      step="0.01"
                      value={formData.daily_rate_province}
                      onChange={(e) => updateFormData('daily_rate_province', e.target.value)}
                      placeholder="Въведете надница..."
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Твърда надница София</label>
                    <input
                      type="number"
                      className="form-input"
                      step="0.01"
                      value={formData.daily_rate_sofia}
                      onChange={(e) => updateFormData('daily_rate_sofia', e.target.value)}
                      placeholder="Въведете надница..."
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">ДТБ (Добавка трудова безопасност)</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    value={formData.dtb_allowance}
                    onChange={(e) => updateFormData('dtb_allowance', e.target.value)}
                    placeholder="Въведете добавка..."
                  />
                </div>
              </>
            )}

            <h3 style={{ marginTop: '20px', marginBottom: '10px' }}>Информация за провеждане на подбора</h3>

            <div className="form-group">
              <label className="form-label">
                <input
                  type="checkbox"
                  checked={formData.i_will_sort_applications}
                  onChange={(e) => updateFormData('i_will_sort_applications', e.target.checked)}
                  style={{ marginRight: '8px' }}
                />
                Аз ще сортирам получените кандидатури
              </label>
              <small style={{ color: '#666', fontSize: '12px', marginTop: '4px', display: 'block', marginLeft: '28px' }}>
                Ако изберете тази опция това означава, че всички автобиографии ще бъдат изпращани до вас
              </small>
            </div>

            <div className="form-group">
              <label className="form-label">
                <input
                  type="checkbox"
                  checked={formData.hr_initial_interview}
                  onChange={(e) => updateFormData('hr_initial_interview', e.target.checked)}
                  style={{ marginRight: '8px' }}
                />
                Желая първоначално интервю да бъде проведено само от отдел ЧР
              </label>
            </div>
          </>
        )}

        {/* HIRING FORM */}
        {requestType === 'hiring' && (
          <>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Име на кандидат</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.candidate_name}
                  onChange={(e) => updateFormData('candidate_name', e.target.value)}
                  placeholder="Име на кандидата (незадължително)"
                />
              </div>

              <div className="form-group">
                <label className="form-label">ЕГН</label>
                <input
                  type="text"
                  className="form-input"
                  maxLength={10}
                  value={formData.candidate_egn}
                  onChange={(e) => updateFormData('candidate_egn', e.target.value)}
                  placeholder="ЕГН (незадължително)"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Прикачен документ (лична карта и др.)</label>
              <input
                type="file"
                className="form-input"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null
                  updateFormData('candidate_attachment', file)
                }}
              />
              {formData.candidate_attachment && (
                <small style={{ color: '#666', marginTop: '4px', display: 'block' }}>
                  Избран файл: {formData.candidate_attachment.name}
                </small>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Длъжност *</label>
              <select
                className="form-select"
                value={formData.position_type_hiring}
                onChange={(e) => {
                  updateFormData('position_type_hiring', e.target.value)
                  if (e.target.value === 'existing') {
                    updateFormData('new_position_title_hiring', '')
                    updateFormData('new_position_description_hiring', '')
                  } else {
                    updateFormData('position', '')
                  }
                }}
                required
              >
                <option value="existing">Съществуваща длъжност</option>
                <option value="new">Нова длъжност</option>
              </select>
            </div>

            {formData.position_type_hiring === 'existing' ? (
              <div className="form-group">
                <label className="form-label">Изберете длъжност *</label>
                <select
                  className="form-select"
                  value={formData.position}
                  onChange={(e) => handlePositionChange(e.target.value)}
                  required
                >
                  <option value="">Изберете длъжност</option>
                  {positions
                    .filter(pos => user?.role === 'director' ? pos.department === user.department : true)
                    .map((pos) => (
                      <option key={pos.id} value={pos.title}>
                        {pos.title}
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">Име на нова длъжност *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.new_position_title_hiring}
                    onChange={(e) => {
                      updateFormData('new_position_title_hiring', e.target.value)
                      updateFormData('position', e.target.value)
                    }}
                    placeholder="Въведете име на длъжност..."
                    required={formData.position_type_hiring === 'new'}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Детайли за длъжността</label>
                  <textarea
                    className="form-textarea"
                    rows={4}
                    value={formData.new_position_description_hiring}
                    onChange={(e) => updateFormData('new_position_description_hiring', e.target.value)}
                    placeholder="Опишете длъжността и отговорностите..."
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Тип позиция *</label>
              <div style={{ marginTop: '8px' }}>
                <label style={{ display: 'block', marginBottom: '8px' }}>
                  <input
                    type="radio"
                    name="is_production_position_hiring"
                    checked={!formData.is_production_position_hiring}
                    onChange={() => updateFormData('is_production_position_hiring', false)}
                    style={{ marginRight: '8px' }}
                  />
                  Щатна позиция (офис)
                </label>
                <label style={{ display: 'block' }}>
                  <input
                    type="radio"
                    name="is_production_position_hiring"
                    checked={formData.is_production_position_hiring}
                    onChange={() => updateFormData('is_production_position_hiring', true)}
                    style={{ marginRight: '8px' }}
                  />
                  Производствена позиция
                </label>
              </div>
            </div>

            {!formData.is_production_position_hiring ? (
              <div className="form-group">
                <label className="form-label">Нетно възнаграждение</label>
                <input
                  type="number"
                  className="form-input"
                  step="0.01"
                  value={formData.net_salary_hiring}
                  onChange={(e) => updateFormData('net_salary_hiring', e.target.value)}
                  placeholder="Нетно възнаграждение"
                />
              </div>
            ) : (
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Надница провинция</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    value={formData.daily_rate_province_hiring}
                    onChange={(e) => updateFormData('daily_rate_province_hiring', e.target.value)}
                    placeholder="Надница провинция"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Надница София</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    value={formData.daily_rate_sofia_hiring}
                    onChange={(e) => updateFormData('daily_rate_sofia_hiring', e.target.value)}
                    placeholder="Надница София"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">ДТБ добавка</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    value={formData.dtb_allowance_hiring}
                    onChange={(e) => updateFormData('dtb_allowance_hiring', e.target.value)}
                    placeholder="Добавка трудова безопасност"
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">
                <input
                  type="checkbox"
                  checked={formData.manages_vehicles}
                  onChange={(e) => updateFormData('manages_vehicles', e.target.checked)}
                  style={{ marginRight: '8px' }}
                />
                Лицето ще управлява МПС и/или ПСМ
              </label>
            </div>

            <div className="form-group">
              <label className="form-label">Тип договор *</label>
              <select
                className="form-select"
                value={formData.contract_type}
                onChange={(e) => updateFormData('contract_type', e.target.value)}
                required
              >
                <option value="permanent">Безсрочен трудов договор</option>
                <option value="fixed_term">Срочен трудов договор</option>
                <option value="project">Срочен до завършване на определена работа</option>
              </select>
            </div>

            {formData.contract_type === 'project' && (
              <div className="form-group">
                <label className="form-label">Име на проект</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.project_name}
                  onChange={(e) => updateFormData('project_name', e.target.value)}
                  placeholder="Въведете име на проект..."
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Кандидатът е препоръчан от</label>
              <input
                type="text"
                className="form-input"
                value={formData.recommended_by}
                onChange={(e) => updateFormData('recommended_by', e.target.value)}
                placeholder="Име на препоръчващия..."
              />
            </div>

            <div className="form-group">
              <label className="form-label">ИТ техника</label>
              <div style={{ marginTop: '8px' }}>
                <label style={{ display: 'block', marginBottom: '8px' }}>
                  <input
                    type="checkbox"
                    checked={formData.it_equipment_computer}
                    onChange={(e) => updateFormData('it_equipment_computer', e.target.checked)}
                    style={{ marginRight: '8px' }}
                  />
                  Компютър
                </label>
                <label style={{ display: 'block', marginBottom: '8px' }}>
                  <input
                    type="checkbox"
                    checked={formData.it_equipment_laptop}
                    onChange={(e) => updateFormData('it_equipment_laptop', e.target.checked)}
                    style={{ marginRight: '8px' }}
                  />
                  Лаптоп
                </label>
                <label style={{ display: 'block' }}>
                  <input
                    type="checkbox"
                    checked={formData.it_equipment_phone}
                    onChange={(e) => updateFormData('it_equipment_phone', e.target.checked)}
                    style={{ marginRight: '8px' }}
                  />
                  Телефон
                </label>
              </div>
            </div>
          </>
        )}

        {/* TERMINATION FORM */}
        {requestType === 'termination' && (
          <>
            <div className="form-group">
              <label className="form-label">Служител *</label>
              <select
                className="form-select"
                value={formData.employee_id}
                onChange={(e) => handleEmployeeChange(e.target.value)}
                required
              >
                <option value="">Изберете служител</option>
                {employees
                  .filter(emp => user?.role === 'director' ? emp.department === user.department : true)
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Основание *</label>
              <select
                className="form-select"
                value={formData.termination_basis}
                onChange={(e) => updateFormData('termination_basis', e.target.value)}
                required
              >
                <option value="mutual_agreement">По взаимно съгласие</option>
                <option value="probation_period">В изпитателен срок</option>
                <option value="employer_request">По искане на работодателя</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Причина за прекратяване</label>
              <textarea
                className="form-textarea"
                value={formData.termination_reason}
                onChange={(e) => updateFormData('termination_reason', e.target.value)}
                placeholder="Опишете причината..."
              />
            </div>
          </>
        )}

        {/* CHANGE FORM */}
        {requestType === 'change' && (
          <>
            <div className="form-group">
              <label className="form-label">Служител *</label>
              <select
                className="form-select"
                value={formData.employee_id}
                onChange={(e) => handleEmployeeChange(e.target.value)}
                required
              >
                <option value="">Изберете служител</option>
                {employees
                  .filter(emp => user?.role === 'director' ? emp.department === user.department : true)
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name}
                    </option>
                  ))}
              </select>
            </div>

            {/* Показване на данните на избрания служител */}
            {formData.employee_id && (
              <div style={{ 
                padding: '15px', 
                background: '#f8f9fa', 
                borderRadius: '6px', 
                marginBottom: '20px',
                border: '1px solid #dee2e6'
              }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '600' }}>
                  Текущи данни на служителя
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '13px' }}>
                  {formData.selected_employee_data.hire_date && (
                    <div>
                      <strong>Дата на назначаване:</strong> {formData.selected_employee_data.hire_date}
                    </div>
                  )}
                  {formData.selected_employee_data.position && (
                    <div>
                      <strong>Длъжност:</strong> {formData.selected_employee_data.position}
                    </div>
                  )}
                  {!formData.selected_employee_data.is_production && formData.selected_employee_data.current_salary && (
                    <div>
                      <strong>Щатна заплата:</strong> {formData.selected_employee_data.current_salary} лв
                    </div>
                  )}
                  {formData.selected_employee_data.is_production && (
                    <>
                      {formData.selected_employee_data.daily_rate_sofia && (
                        <div>
                          <strong>Надница София:</strong> {formData.selected_employee_data.daily_rate_sofia} лв
                        </div>
                      )}
                      {formData.selected_employee_data.daily_rate_province && (
                        <div>
                          <strong>Надница провинция:</strong> {formData.selected_employee_data.daily_rate_province} лв
                        </div>
                      )}
                      {formData.selected_employee_data.dtb_allowance && (
                        <div>
                          <strong>ДТБ добавка:</strong> {formData.selected_employee_data.dtb_allowance} лв
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Тип промяна *</label>
              <div style={{ marginTop: '8px' }}>
                <label style={{ display: 'block', marginBottom: '8px' }}>
                  <input
                    type="checkbox"
                    checked={formData.change_salary}
                    onChange={(e) => updateFormData('change_salary', e.target.checked)}
                    style={{ marginRight: '8px' }}
                  />
                  Щатна заплата
                </label>
                <label style={{ display: 'block', marginBottom: '8px' }}>
                  <input
                    type="checkbox"
                    checked={formData.change_daily_rate}
                    onChange={(e) => updateFormData('change_daily_rate', e.target.checked)}
                    style={{ marginRight: '8px' }}
                  />
                  Надница
                </label>
                <label style={{ display: 'block', marginBottom: '8px' }}>
                  <input
                    type="checkbox"
                    checked={formData.change_position}
                    onChange={(e) => updateFormData('change_position', e.target.checked)}
                    style={{ marginRight: '8px' }}
                  />
                  Длъжност
                </label>
                <label style={{ display: 'block', marginBottom: '8px' }}>
                  <input
                    type="checkbox"
                    checked={formData.change_transfer}
                    onChange={(e) => updateFormData('change_transfer', e.target.checked)}
                    style={{ marginRight: '8px' }}
                  />
                  Преназначаване в друг отдел
                </label>
                <label style={{ display: 'block' }}>
                  <input
                    type="checkbox"
                    checked={formData.change_additional}
                    onChange={(e) => updateFormData('change_additional', e.target.checked)}
                    style={{ marginRight: '8px' }}
                  />
                  Заповед/ДС за допълнителни дейности
                </label>
              </div>
            </div>

            {/* Щатна заплата */}
            {formData.change_salary && (
              <div className="form-group">
                <label className="form-label">Нова нетна заплата *</label>
                <input
                  type="number"
                  className="form-input"
                  step="0.01"
                  value={formData.new_net_salary}
                  onChange={(e) => updateFormData('new_net_salary', e.target.value)}
                  placeholder="Нова нетна заплата"
                  required={formData.change_salary}
                />
              </div>
            )}

            {/* Надница */}
            {formData.change_daily_rate && (
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Надница София</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    value={formData.new_daily_rate_sofia}
                    onChange={(e) => updateFormData('new_daily_rate_sofia', e.target.value)}
                    placeholder="Надница София"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Надница провинция</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    value={formData.new_daily_rate_province}
                    onChange={(e) => updateFormData('new_daily_rate_province', e.target.value)}
                    placeholder="Надница провинция"
                  />
                </div>
              </div>
            )}

            {/* Длъжност */}
            {formData.change_position && (
              <>
                <div className="form-group">
                  <label className="form-label">Тип длъжност *</label>
                  <select
                    className="form-select"
                    value={formData.new_position_type_change}
                    onChange={(e) => {
                      updateFormData('new_position_type_change', e.target.value)
                      if (e.target.value === 'existing') {
                        updateFormData('new_position_title', '')
                        updateFormData('new_position_description', '')
                      }
                    }}
                    required={formData.change_position}
                  >
                    <option value="existing">Съществуваща длъжност</option>
                    <option value="new">Нова длъжност</option>
                  </select>
                </div>

                {formData.new_position_type_change === 'existing' ? (
                  <div className="form-group">
                    <label className="form-label">Изберете длъжност *</label>
                    <select
                      className="form-select"
                      value={formData.new_position_title}
                      onChange={(e) => updateFormData('new_position_title', e.target.value)}
                      required={formData.change_position && formData.new_position_type_change === 'existing'}
                    >
                      <option value="">Изберете длъжност</option>
                      {positions
                        .filter(pos => user?.role === 'director' ? pos.department === user.department : true)
                        .map((pos) => (
                          <option key={pos.id} value={pos.title}>
                            {pos.title}
                          </option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label">Име на нова длъжност *</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.new_position_title}
                        onChange={(e) => updateFormData('new_position_title', e.target.value)}
                        placeholder="Въведете име на длъжност..."
                        required={formData.change_position && formData.new_position_type_change === 'new'}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Детайли за длъжността</label>
                      <textarea
                        className="form-textarea"
                        rows={4}
                        value={formData.new_position_description}
                        onChange={(e) => updateFormData('new_position_description', e.target.value)}
                        placeholder="Опишете длъжността и отговорностите..."
                      />
                    </div>
                  </>
                )}
              </>
            )}

            {/* Преназначаване */}
            {formData.change_transfer && (
              <>
                <div className="form-group">
                  <label className="form-label">Ново направление *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.transfer_new_department}
                    onChange={(e) => updateFormData('transfer_new_department', e.target.value)}
                    placeholder="Въведете ново направление..."
                    required={formData.change_transfer}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <input
                      type="checkbox"
                      checked={formData.transfer_change_position}
                      onChange={(e) => {
                        updateFormData('transfer_change_position', e.target.checked)
                        if (!e.target.checked) {
                          updateFormData('transfer_new_position', '')
                        }
                      }}
                      style={{ marginRight: '8px' }}
                    />
                    Промяна на длъжност в новото направление
                  </label>
                </div>

                {formData.transfer_change_position && (
                  <div className="form-group">
                    <label className="form-label">Нова длъжност *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.transfer_new_position}
                      onChange={(e) => updateFormData('transfer_new_position', e.target.value)}
                      placeholder="Въведете нова длъжност..."
                      required={formData.transfer_change_position}
                    />
                  </div>
                )}
              </>
            )}

            {/* Заповед/ДС за допълнителни дейности */}
            {formData.change_additional && (
              <>
                <div className="form-group">
                  <label className="form-label">Описание на промяната *</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    value={formData.additional_description}
                    onChange={(e) => updateFormData('additional_description', e.target.value)}
                    placeholder="Опишете промяната..."
                    required={formData.change_additional}
                  />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Стойност на заповедта *</label>
                    <input
                      type="number"
                      className="form-input"
                      step="0.01"
                      value={formData.additional_amount}
                      onChange={(e) => updateFormData('additional_amount', e.target.value)}
                      placeholder="Стойност"
                      required={formData.change_additional}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Краен срок</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.additional_deadline}
                      onChange={(e) => updateFormData('additional_deadline', e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {requestType !== 'termination' && (
          <div className="form-group">
            <label className="form-label">Забележки</label>
            <textarea
              className="form-textarea"
              value={formData.notes}
              onChange={(e) => updateFormData('notes', e.target.value)}
              placeholder={requestType === 'recruitment' 
                ? "Моля ако има допълнителни изисквания, които трябва да бъдат съобразени на този етап да ги опишете в полето..."
                : "Допълнителна информация..."
              }
              rows={4}
            />
            {requestType === 'recruitment' && (
              <small style={{ color: '#666', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                Моля ако има допълнителни изисквания, които трябва да бъдат съобразени на този етап да ги опишете в полето
              </small>
            )}
          </div>
        )}

        </fieldset>

        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
          {!isReadOnly && (
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? (editId ? 'Запазване...' : 'Създаване...') : (editId ? 'Запази промените' : 'Създай заявка')}
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/')}
          >
            {isReadOnly ? 'Назад' : 'Отказ'}
          </button>
        </div>
        </form>
      )}
    </div>
  )
}
