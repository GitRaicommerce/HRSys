import { useQuery } from '@tanstack/react-query'
import api from '../services/api'

interface Statistics {
  total_employees: number
  total_requests: number
  pending_requests: number
  completed_requests: number
  rejected_requests: number
  user_total_requests: number
  user_completed_requests: number
  requests_by_type: Record<string, number>
  hr_statistics: Array<{
    name: string
    unprocessed: number
    processed: number
  }>
  probation_ending: Array<{
    employee_name: string
    position: string
    department: string
    hire_date: string
    probation_end_date: string
    days_until_end: number
  }>
  recommended_employees: Array<{
    candidate_name: string
    recommended_by: string
    position: string
    department: string
    hire_date: string
  }>
}

const REQUEST_TYPE_LABELS: Record<string, string> = {
  recruitment: 'Подбор',
  hiring: 'Назначаване',
  termination: 'Прекратяване',
  change: 'Промяна',
}

export default function Statistics() {
  const { data: stats, isLoading } = useQuery<Statistics>({
    queryKey: ['statistics'],
    queryFn: async () => {
      const response = await api.get('/statistics/dashboard')
      return response.data
    },
  })

  if (isLoading) {
    return <div className="loading">Зареждане...</div>
  }

  if (!stats) {
    return <div className="loading">Няма данни</div>
  }

  const completionRate = stats.user_total_requests > 0
    ? Math.round((stats.user_completed_requests / stats.user_total_requests) * 100)
    : 0

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Общо служители</div>
          <div className="stat-value">{stats.total_employees}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Общо заявки</div>
          <div className="stat-value">{stats.total_requests}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Моите заявки</div>
          <div className="stat-value">{stats.user_total_requests}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Моите изпълнени</div>
          <div className="stat-value" style={{ color: '#2e7d32' }}>
            {stats.user_completed_requests}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Процент изпълнени (моите)</div>
          <div className="stat-value" style={{ color: '#2e7d32' }}>
            {completionRate}%
          </div>
        </div>
      </div>

      {/* Справка за край на изпитателен срок */}
      <div className="card">
        <h2>Справка: Край на изпитателен срок</h2>
        <p style={{ marginBottom: '15px', color: '#666', fontSize: '0.9em' }}>
          Изпитателният срок е 6 месеца от датата на назначаване
        </p>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Служител</th>
                <th>Длъжност</th>
                <th>Направление</th>
                <th>Дата на назначаване</th>
                <th>Край на изпитателен срок</th>
                <th>Оставащи дни</th>
              </tr>
            </thead>
            <tbody>
              {stats.probation_ending.map((item, index) => (
                <tr key={index}>
                  <td><strong>{item.employee_name}</strong></td>
                  <td>{item.position}</td>
                  <td>{item.department}</td>
                  <td>{new Date(item.hire_date).toLocaleDateString('bg-BG')}</td>
                  <td>{new Date(item.probation_end_date).toLocaleDateString('bg-BG')}</td>
                  <td style={{ 
                    color: item.days_until_end < 0 ? '#d32f2f' : item.days_until_end <= 30 ? '#e65100' : '#2e7d32',
                    fontWeight: 600
                  }}>
                    {item.days_until_end < 0 
                      ? `Изтекъл преди ${Math.abs(item.days_until_end)} дни` 
                      : `${item.days_until_end} дни`}
                  </td>
                </tr>
              ))}
              {stats.probation_ending.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#999' }}>
                    Няма служители с изтичащ изпитателен срок
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Справка за препоръчани служители */}
      <div className="card">
        <h2>Справка: Препоръчани служители</h2>
        <p style={{ marginBottom: '15px', color: '#666', fontSize: '0.9em' }}>
          Служители, назначени по препоръка на колега
        </p>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Кандидат (назначен)</th>
                <th>Препоръчан от</th>
                <th>Длъжност</th>
                <th>Направление</th>
                <th>Дата на назначаване</th>
              </tr>
            </thead>
            <tbody>
              {stats.recommended_employees.map((item, index) => (
                <tr key={index}>
                  <td><strong>{item.candidate_name}</strong></td>
                  <td style={{ color: '#1976d2', fontWeight: 600 }}>{item.recommended_by}</td>
                  <td>{item.position}</td>
                  <td>{item.department}</td>
                  <td>
                    {item.hire_date !== '-' 
                      ? new Date(item.hire_date).toLocaleDateString('bg-BG')
                      : '-'}
                  </td>
                </tr>
              ))}
              {stats.recommended_employees.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: '#999' }}>
                    Няма препоръчани служители
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Старите статистики - запазваме ги */}
      <div className="card">
        <h2>Статистика по служители на ЧР</h2>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Служител</th>
                <th>Необработени</th>
                <th>Обработени</th>
              </tr>
            </thead>
            <tbody>
              {stats.hr_statistics.map((hr) => (
                <tr key={hr.name}>
                  <td><strong>{hr.name}</strong></td>
                  <td style={{ color: '#e65100' }}>{hr.unprocessed}</td>
                  <td style={{ color: '#2e7d32' }}>{hr.processed}</td>
                </tr>
              ))}
              {stats.hr_statistics.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', color: '#999' }}>
                    Няма данни
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Заявки по тип</h2>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Тип заявка</th>
                <th>Брой</th>
                <th>Процент</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(stats.requests_by_type).map(([type, count]) => (
                <tr key={type}>
                  <td>{REQUEST_TYPE_LABELS[type] || type}</td>
                  <td><strong>{count}</strong></td>
                  <td>
                    {stats.total_requests > 0
                      ? Math.round((count / stats.total_requests) * 100)
                      : 0}
                    %
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
