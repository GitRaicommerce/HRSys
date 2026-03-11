import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import RequestsList from '../components/RequestsList'
import CreateRequest from '../components/CreateRequest'
import EmployeesList from '../components/EmployeesList'
import Statistics from '../components/Statistics'
import ImportData from '../components/ImportData'

const isHR = (role?: string) => role === 'hr' || role === 'hr_director'

const getRoleLabel = (role?: string) => {
  if (role === 'hr_director') return 'Директор ЧР'
  if (role === 'hr') return 'ЧР'
  return 'Директор'
}

export default function Dashboard() {
  const { user, logout } = useAuth()
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div>
      <header className="header">
        <div className="header-content">
          <h1>HR Система</h1>
          <div className="header-right">
            <div className="user-info">
              <span>{user?.full_name}</span>
              <span className="user-badge">
                {getRoleLabel(user?.role)}
              </span>
              {user?.department && (
                <span className="user-badge">{user.department}</span>
              )}
            </div>
            <button onClick={logout} className="btn btn-secondary">
              Изход
            </button>
          </div>
        </div>
      </header>

      <div className="container">
        <nav className="nav">
          <div className="nav-tabs">
            <Link
              to="/"
              className={`nav-tab ${isActive('/') ? 'active' : ''}`}
            >
              {isHR(user?.role) ? 'Заявки' : 'Моите заявки'}
            </Link>
            <Link
              to="/create"
              className={`nav-tab ${isActive('/create') ? 'active' : ''}`}
            >
              Нова заявка
            </Link>
            <Link
              to="/employees"
              className={`nav-tab ${isActive('/employees') ? 'active' : ''}`}
            >
              Служители
            </Link>
            {isHR(user?.role) && (
              <>
                <Link
                  to="/statistics"
                  className={`nav-tab ${isActive('/statistics') ? 'active' : ''}`}
                >
                  Статистика
                </Link>
                <Link
                  to="/import"
                  className={`nav-tab ${isActive('/import') ? 'active' : ''}`}
                >
                  Импорт данни
                </Link>
              </>
            )}
          </div>
        </nav>

        <Routes>
          <Route path="/" element={<RequestsList />} />
          <Route path="/create" element={<CreateRequest />} />
          <Route path="/employees" element={<EmployeesList />} />
          {isHR(user?.role) && (
            <>
              <Route path="/statistics" element={<Statistics />} />
              <Route path="/import" element={<ImportData />} />
            </>
          )}
        </Routes>
      </div>
    </div>
  )
}
