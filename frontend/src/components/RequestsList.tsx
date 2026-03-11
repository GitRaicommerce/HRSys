import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { bg } from 'date-fns/locale'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'

type RequestType = 'recruitment' | 'hiring' | 'termination' | 'change'
type RequestStatus = 'pending' | 'in_progress' | 'completed' | 'rejected' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED'

interface UserSimple {
  id: number
  username: string
  full_name: string
  role: string
}

interface Request {
  id: number
  request_type: RequestType
  status: RequestStatus
  submitted_by: number
  submitted_by_user?: UserSimple
  assigned_to?: number
  assigned_to_user?: UserSimple
  deadline?: string
  employee_id?: number
  employee?: {
    id: number
    full_name: string
    egn?: string
    position?: string
    department?: string
    base_salary?: number
  }
  department?: string
  position?: string
  submitted_date: string
  effective_date?: string
  completed_date?: string
  notes?: string
  recruitment_details?: string
  hiring_details?: string
  termination_details?: string
  change_details?: string
}

const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  recruitment: 'Подбор',
  hiring: 'Назначаване',
  termination: 'Прекратяване',
  change: 'Промяна',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Чакаща',
  in_progress: 'Чакаща',
  completed: 'Изпълнена',
  rejected: 'Изпълнена',
  PENDING: 'Чакаща',
  IN_PROGRESS: 'Чакаща',
  COMPLETED: 'Изпълнена',
  REJECTED: 'Изпълнена',
}

const isHR = (role?: string) => role?.toUpperCase() === 'HR' || role?.toUpperCase() === 'HR_DIRECTOR'

export default function RequestsList() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [filterType, setFilterType] = useState<RequestType | 'all'>('all')
  const [filterStatus, setFilterStatus] = useState<RequestStatus | 'all'>('all')
  const [sortBy, setSortBy] = useState<'submitted' | 'effective'>('submitted')
  const [filterSubmittedMonth, setFilterSubmittedMonth] = useState<string>('all')
  const [filterEffectiveMonth, setFilterEffectiveMonth] = useState<string>('all')
  const [hrMessage, setHrMessage] = useState<string>('')
  const [completingRequestId, setCompletingRequestId] = useState<number | null>(null)

  const isDirectorView = !isHR(user?.role)


  // Fetch requests
  const { data: requests = [], isLoading } = useQuery<Request[]>({
    queryKey: ['requests', filterType, filterStatus],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filterType !== 'all') params.append('request_type', filterType)
      if (filterStatus !== 'all') params.append('status', filterStatus)

      const response = await api.get(`/requests?${params}`)
      return response.data
    },
  })

  // Fetch HR users for assignment
  const { data: hrUsers = [] } = useQuery<UserSimple[]>({
    queryKey: ['hr-users'],
    queryFn: async () => {
      const response = await api.get('/hr-users')
      return response.data
    },
    enabled: isHR(user?.role),
  })

  // Update request mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      await api.patch(`/requests/${id}`, data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] })
    },
  })

  const isUnprocessed = (status?: RequestStatus) => {
    const statusValue = status?.toUpperCase()
    return statusValue === 'PENDING' || statusValue === 'IN_PROGRESS'
  }

  // Директорите и HR виждат само чакащи и в процес
  let filteredRequests = isDirectorView || isHR(user?.role)
    ? requests.filter((request) => isUnprocessed(request.status))
    : requests

  // Филтриране по месец на подаване
  if (filterSubmittedMonth !== 'all') {
    filteredRequests = filteredRequests.filter(request => {
      const date = new Date(request.submitted_date)
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      return monthYear === filterSubmittedMonth
    })
  }

  // Филтриране по месец на влизане в сила
  if (filterEffectiveMonth !== 'all' && filterEffectiveMonth) {
    filteredRequests = filteredRequests.filter(request => {
      if (!request.effective_date) return false
      const date = new Date(request.effective_date)
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      return monthYear === filterEffectiveMonth
    })
  }


  const sortedRequests = [...filteredRequests].sort((a, b) => {
    // Първо групиране по име на служител/кандидат
    const getPersonName = (req: Request) => {
      if (req.employee?.full_name) return req.employee.full_name
      if (req.request_type === 'hiring') {
        try {
          const details = JSON.parse(req.hiring_details || '{}')
          return details.candidate_name || ''
        } catch (e) {
          return ''
        }
      }
      return ''
    }
    
    const nameA = getPersonName(a).toLowerCase()
    const nameB = getPersonName(b).toLowerCase()
    
    if (nameA && nameB && nameA !== nameB) {
      return nameA.localeCompare(nameB, 'bg')
    }
    
    // За HR потребители - първо необработени (PENDING, IN_PROGRESS), след това обработени
    if (isHR(user?.role)) {
      const aIsUnprocessed = isUnprocessed(a.status)
      const bIsUnprocessed = isUnprocessed(b.status)
      
      if (aIsUnprocessed && !bIsUnprocessed) return -1
      if (!aIsUnprocessed && bIsUnprocessed) return 1
    }
    
    // След това сортиране по избрания критерий
    if (sortBy === 'submitted') {
      return new Date(b.submitted_date).getTime() - new Date(a.submitted_date).getTime()
    } else {
      const dateA = a.effective_date ? new Date(a.effective_date).getTime() : 0
      const dateB = b.effective_date ? new Date(b.effective_date).getTime() : 0
      return dateB - dateA
    }
  })

  const handleComplete = async (requestId: number) => {
    setCompletingRequestId(requestId)
    setHrMessage('')
  }

  const confirmComplete = async () => {
    if (!completingRequestId) return
    
    try {
      // Ако има съобщение, запази го в notes
      if (hrMessage.trim()) {
        await updateMutation.mutateAsync({
          id: completingRequestId,
          data: {
            notes: hrMessage,
            status: 'completed'
          }
        })
      } else {
        await updateMutation.mutateAsync({
          id: completingRequestId,
          data: { status: 'completed' }
        })
      }
      
      setCompletingRequestId(null)
      setHrMessage('')
    } catch (error) {
      console.error('Грешка при приключване:', error)
      alert('Грешка при приключване на заявката')
    }
  }

  const handleAssignedToChange = async (requestId: number, newAssignedTo: number | undefined, currentDeadline: string) => {
    updateMutation.mutate({
      id: requestId,
      data: {
        assigned_to: newAssignedTo,
        deadline: currentDeadline || null,
      },
    })
  }

  const handleGenerateForm = async (requestId: number) => {
    try {
      const response = await api.get(`/requests/${requestId}/generate-form`, {
        responseType: 'blob'
      })
      
      // Създай URL за сваляне
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      
      // Вземи името на файла от headers или използвай default
      const contentDisposition = response.headers['content-disposition']
      let filename = `Заявка_${requestId}.docx`
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename=(.+)/)
        if (filenameMatch) {
          filename = filenameMatch[1]
        }
      }
      
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Грешка при генериране на бланка:', error)
      alert('Грешка при генериране на бланка')
    }
  }

  if (isLoading) {
    return <div className="loading">Зареждане...</div>
  }

  return (
    <div>
      {/* Statistics for HR */}
      {isHR(user?.role) && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Общо</div>
            <div className="stat-value">{requests.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Необработени</div>
            <div className="stat-value" style={{ color: '#e65100' }}>
              {requests.filter((r) => r.status?.toUpperCase() === 'PENDING' || r.status?.toUpperCase() === 'IN_PROGRESS').length}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Обработени</div>
            <div className="stat-value" style={{ color: '#2e7d32' }}>
              {requests.filter((r) => r.status?.toUpperCase() === 'COMPLETED' || r.status?.toUpperCase() === 'REJECTED').length}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h2>{isHR(user?.role) ? 'Всички заявки' : 'Моите заявки'}</h2>

        {/* Filters */}
        <div className="filters">
          <div className="filter-item">
            <label className="form-label">Тип заявка</label>
            <select
              className="form-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
            >
              <option value="all">Всички</option>
              <option value="recruitment">Подбор</option>
              <option value="hiring">Назначаване</option>
              <option value="termination">Прекратяване</option>
              <option value="change">Промяна</option>
            </select>
          </div>

          {isHR(user?.role) && (
            <div className="filter-item">
              <label className="form-label">Статус</label>
              <select
                className="form-select"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
              >
                <option value="all">Всички</option>
                <option value="pending">Чакащи</option>
                <option value="in_progress">В процес</option>
                <option value="completed">Изпълнени</option>
                <option value="rejected">Отхвърлени</option>
              </select>
            </div>
          )}

          {isHR(user?.role) && (
            <div className="filter-item">
              <label className="form-label">Подадени в месец</label>
              <select
                className="form-select"
                value={filterSubmittedMonth}
                onChange={(e) => setFilterSubmittedMonth(e.target.value)}
              >
                <option value="all">Всички месеци</option>
                {Array.from(new Set(requests.map(r => {
                  const date = new Date(r.submitted_date)
                  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
                }))).sort().reverse().map(month => {
                  const [year, m] = month.split('-')
                  const monthName = new Date(parseInt(year), parseInt(m) - 1).toLocaleString('bg', { month: 'long', year: 'numeric' })
                  return <option key={month} value={month}>{monthName}</option>
                })}
              </select>
            </div>
          )}

          {isHR(user?.role) && (
            <div className="filter-item">
              <label className="form-label">В сила в месец</label>
              <select
                className="form-select"
                value={filterEffectiveMonth}
                onChange={(e) => setFilterEffectiveMonth(e.target.value)}
              >
                <option value="all">Всички месеци</option>
                {Array.from(new Set(requests.filter(r => r.effective_date).map(r => {
                  const date = new Date(r.effective_date!)
                  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
                }))).sort().reverse().map(month => {
                  const [year, m] = month.split('-')
                  const monthName = new Date(parseInt(year), parseInt(m) - 1).toLocaleString('bg', { month: 'long', year: 'numeric' })
                  return <option key={month} value={month}>{monthName}</option>
                })}
              </select>
            </div>
          )}

          <div className="filter-item">
            <label className="form-label">Сортиране</label>
            <select
              className="form-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
            >
              <option value="submitted">Дата на подаване</option>
              <option value="effective">Дата на влизане в сила</option>
            </select>
          </div>
        </div>

        {/* Requests table */}
        {sortedRequests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p>Няма намерени заявки</p>
          </div>
        ) : (
          <div className="table-container" style={{ overflowX: 'auto', width: '100%' }}>
            <table className="table" style={{ minWidth: isHR(user?.role) ? '1100px' : '980px' }}>
              <thead>
                <tr style={{ fontSize: '0.8em' }}>
                  <th style={{ width: '50px', minWidth: '50px', padding: '3px 5px' }}>№</th>
                  <th style={{ width: '85px', minWidth: '85px', padding: '3px 5px' }}>Тип</th>
                  <th style={{ width: '95px', minWidth: '95px', padding: '3px 5px' }}>Статус</th>
                  <th style={{ width: '75px', minWidth: '75px', padding: '3px 5px' }}>В сила</th>
                  {isHR(user?.role) && <th style={{ width: '150px', minWidth: '150px', padding: '3px 5px' }}>Отговорник</th>}
                  {isHR(user?.role) && <th style={{ width: '95px', minWidth: '95px', padding: '3px 5px' }}>Направление</th>}
                  {isHR(user?.role) && <th style={{ width: '200px', minWidth: '200px', padding: '3px 5px' }}>Забележка</th>}
                  <th style={{ width: '75px', minWidth: '75px', padding: '3px 5px' }}>Подадена</th>
                  {isHR(user?.role) && <th style={{ width: '70px', minWidth: '70px', padding: '3px 5px' }}>Бланка</th>}
                  {isHR(user?.role) && <th style={{ width: '70px', minWidth: '70px', padding: '3px 5px' }}>Преглед</th>}
                  {!isHR(user?.role) && <th style={{ minWidth: '150px', padding: '3px 5px' }}>Действия</th>}
                </tr>
              </thead>
              <tbody>
                {sortedRequests.map((request, index) => {
                  const isCompleted = request.status?.toUpperCase() === 'COMPLETED' || request.status?.toUpperCase() === 'REJECTED'
                  return (
                    <tr key={request.id} style={{ fontSize: '0.8em' }}>
                      <td style={{ padding: '3px 5px', whiteSpace: 'nowrap' }}>
                        {index + 1}
                      </td>
                      <td style={{ padding: '3px 5px', whiteSpace: 'nowrap' }}>{REQUEST_TYPE_LABELS[request.request_type]}</td>
                      <td style={{ padding: '3px 5px' }}>
                        {isHR(user?.role) ? (
                          <select
                            className="form-select"
                            style={{ 
                              width: '100%',
                              fontSize: '0.8em',
                              padding: '2px 4px',
                              backgroundColor: request.status === 'pending' || request.status === 'PENDING' ? '#ffebee' : 
                                             request.status === 'completed' || request.status === 'COMPLETED' ? '#e8f5e9' : 
                                             request.status === 'in_progress' || request.status === 'IN_PROGRESS' ? '#fff3e0' : 'white',
                              color: request.status === 'pending' || request.status === 'PENDING' ? '#c62828' : 
                                     request.status === 'completed' || request.status === 'COMPLETED' ? '#2e7d32' : 
                                     request.status === 'in_progress' || request.status === 'IN_PROGRESS' ? '#e65100' : 'black',
                              fontWeight: 600
                            }}
                            value={request.status}
                            onChange={(e) => {
                              if (e.target.value === 'completed') {
                                handleComplete(request.id)
                              } else {
                                updateMutation.mutate({
                                  id: request.id,
                                  data: { status: e.target.value }
                                })
                              }
                            }}
                          >
                            <option value="pending">Чакаща</option>
                            <option value="in_progress">В процес</option>
                            <option value="completed">Изпълнена</option>
                          </select>
                        ) : (
                          <span className={`status-badge status-${request.status.replace('_', '-')}`}>
                            {STATUS_LABELS[request.status]}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '3px 5px', whiteSpace: 'nowrap' }}>
                        {request.effective_date ? format(new Date(request.effective_date), 'dd.MM.yyyy', { locale: bg }) : '-'}
                      </td>
                      {isHR(user?.role) && (
                        <td style={{ padding: '3px 5px' }}>
                          <select
                            className="form-select"
                            style={{ width: '100%', fontSize: '0.8em', padding: '2px 4px' }}
                            value={request.assigned_to || ''}
                            onChange={(e) => {
                              const newAssignedTo = e.target.value ? Number(e.target.value) : undefined
                              handleAssignedToChange(request.id, newAssignedTo, request.deadline || '')
                            }}
                            disabled={isCompleted}
                          >
                            <option value="">Без отговорник</option>
                            {hrUsers.map((hrUser) => (
                              <option key={hrUser.id} value={hrUser.id}>
                                {hrUser.full_name}
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                      {isHR(user?.role) && (
                        <td style={{ padding: '3px 5px', whiteSpace: 'nowrap' }}>{request.department || '-'}</td>
                      )}
                      {isHR(user?.role) && (
                        <td style={{ padding: '3px 5px', fontSize: '0.8em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={request.notes}>
                          {request.notes || '-'}
                        </td>
                      )}
                      <td style={{ padding: '3px 5px', whiteSpace: 'nowrap' }}>
                        {format(new Date(request.submitted_date), 'dd.MM.yyyy', { locale: bg })}
                      </td>
                      {isHR(user?.role) && (
                        <td style={{ padding: '3px 5px' }}>
                          <button
                            className="btn btn-primary"
                            style={{ padding: '2px 4px', fontSize: '0.75em', whiteSpace: 'nowrap' }}
                            onClick={() => handleGenerateForm(request.id)}
                            title="Генерирай бланка"
                          >
                            📄
                          </button>
                        </td>
                      )}
                      {isHR(user?.role) && (
                        <td style={{ padding: '3px 5px' }}>
                          <button
                            className="btn btn-primary"
                            style={{ padding: '2px 4px', fontSize: '0.75em', whiteSpace: 'nowrap' }}
                            onClick={() => navigate(`/create?view=${request.id}`)}
                            title="Преглед на заявка"
                          >
                            👁️
                          </button>
                        </td>
                      )}
                      {!isHR(user?.role) && (
                        <td style={{ padding: '3px 5px' }}>
                          <button
                            className="btn btn-primary"
                            style={{ padding: '2px 6px', fontSize: '0.8em', whiteSpace: 'nowrap' }}
                            onClick={() => navigate(`/create?view=${request.id}`)}
                          >
                            Преглед
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal за съобщение при приключване */}
      {completingRequestId && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '8px',
            padding: '30px',
            maxWidth: '500px',
            width: '100%'
          }}>
            <h3 style={{ marginBottom: '15px' }}>Приключване на заявка</h3>
            <p style={{ marginBottom: '15px', color: '#666' }}>
              Сигурни ли сте, че искате да маркирате тази заявка като изпълнена?
            </p>
            <div className="form-group">
              <label className="form-label">Съобщение от ЧР (незадължително)</label>
              <textarea
                className="form-textarea"
                rows={4}
                value={hrMessage}
                onChange={(e) => setHrMessage(e.target.value)}
                placeholder="Въведете съобщение или бележка..."
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                className="btn btn-primary"
                onClick={confirmComplete}
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? 'Запазване...' : 'Приключи заявката'}
              </button>
              <button
                className="btn"
                onClick={() => {
                  setCompletingRequestId(null)
                  setHrMessage('')
                }}
                disabled={updateMutation.isPending}
              >
                Отказ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
