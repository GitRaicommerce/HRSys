import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import api from '../services/api'

interface Employee {
  id: number
  full_name: string
  egn?: string
  position?: string
  department?: string
  level?: string
  base_salary: number
  additional_salary: number
  daily_rate: number
  daily_rate_province: number
  daily_rate_sofia: number
  dtb_allowance: number
  hire_date?: string
  probation_end_date?: string
  is_active: boolean
}

export default function EmployeesList() {
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all')

  const { data: employees = [], isLoading } = useQuery<Employee[]>({
    queryKey: ['employees'],
    queryFn: async () => {
      const response = await api.get('/employees')
      return response.data
    },
  })

  if (isLoading) {
    return <div className="loading">Зареждане...</div>
  }

  // Get unique departments
  const departments = Array.from(new Set(employees.map(emp => emp.department).filter(Boolean))) as string[]
  departments.sort((a, b) => a.localeCompare(b, 'bg'))

  // Filter employees by selected department
  const filteredEmployees = selectedDepartment === 'all' 
    ? employees 
    : employees.filter(emp => emp.department === selectedDepartment)

  // Sort employees by department, then alphabetically by name
  const sortedEmployees = [...filteredEmployees].sort((a, b) => {
    // First sort by department
    const deptA = a.department || ''
    const deptB = b.department || ''
    const deptCompare = deptA.localeCompare(deptB, 'bg')
    
    if (deptCompare !== 0) {
      return deptCompare
    }
    
    // Then sort by name
    return a.full_name.localeCompare(b.full_name, 'bg')
  })

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">
            {selectedDepartment === 'all' 
              ? 'Активни служители' 
              : `Служители в ${selectedDepartment}`}
          </div>
          <div className="stat-value">{filteredEmployees.length}</div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2>Служители</h2>
          
          <div className="form-group" style={{ marginBottom: 0, minWidth: '250px' }}>
            <label className="form-label" style={{ marginBottom: '5px' }}>Филтър по направление</label>
            <select
              className="form-select"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
            >
              <option value="all">Всички направления</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </div>

        {sortedEmployees.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <p>Няма намерени служители</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Име</th>
                  <th>Длъжност</th>
                  <th>Твърда надница провинция</th>
                  <th>Твърда надница София</th>
                  <th>Ниво</th>
                  <th>ДТБ*</th>
                  <th>Дата на постъпване</th>
                  <th>Щатна заплата</th>
                </tr>
              </thead>
              <tbody>
                {sortedEmployees.map((employee, index) => {
                  // Show department header when filtering all departments and department changes
                  const showDepartmentHeader = selectedDepartment === 'all' && 
                    (index === 0 || employee.department !== sortedEmployees[index - 1]?.department)
                  
                  return (
                    <>
                      {showDepartmentHeader && (
                        <tr key={`dept-${employee.department || 'none'}`} style={{ backgroundColor: '#f8f9fa' }}>
                          <td colSpan={8} style={{ 
                            fontWeight: 600, 
                            fontSize: '1.05em',
                            padding: '12px 15px',
                            borderTop: index > 0 ? '2px solid #dee2e6' : undefined
                          }}>
                            {employee.department || 'Без направление'}
                          </td>
                        </tr>
                      )}
                      <tr key={employee.id}>
                        <td>
                          <strong>{employee.full_name}</strong>
                        </td>
                        <td>{employee.position || '-'}</td>
                        <td>{employee.daily_rate_province > 0 ? `${employee.daily_rate_province.toLocaleString('bg-BG')} лв` : '-'}</td>
                        <td>{employee.daily_rate_sofia > 0 ? `${employee.daily_rate_sofia.toLocaleString('bg-BG')} лв` : '-'}</td>
                        <td>{employee.level || '-'}</td>
                        <td>{employee.dtb_allowance > 0 ? `${employee.dtb_allowance.toLocaleString('bg-BG')} лв` : '-'}</td>
                        <td>
                          {employee.hire_date 
                            ? new Date(employee.hire_date).toLocaleDateString('bg-BG')
                            : '-'}
                        </td>
                        <td>
                          <strong>
                            {employee.base_salary > 0 ? `${employee.base_salary.toLocaleString('bg-BG')} лв` : '-'}
                          </strong>
                        </td>
                      </tr>
                    </>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        
        <div style={{ marginTop: '10px', fontSize: '12px', color: '#666' }}>
          * ДТБ - Добавка трудова безопасност
        </div>
      </div>
    </div>
  )
}
