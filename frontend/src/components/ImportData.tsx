import { useState } from 'react'
import api from '../services/api'

export default function ImportData() {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
      setResult(null)
      setError('')
    }
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Моля изберете файл')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await api.post('/employees/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      setResult(response.data)
      setFile(null)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Грешка при импорт на файла')
    } finally {
      setLoading(false)
    }
  }

  const downloadTemplate = () => {
    // Create a sample Excel structure
    const csvContent = 'ЕГН,Име,Длъжност,Направление,Ниво,Основна заплата,Допълнително,Надница,Дата на назначаване\n' +
      '8901010123,Георги Димитров,Разработчик,ИТ,Senior,3000,500,150,2020-01-15\n' +
      '9205050234,Елена Стоянова,QA специалист,ИТ,Mid,2200,300,110,2021-03-10\n'

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'template_служители.csv'
    link.click()
  }

  return (
    <div>
      <div className="card">
        <h2>Импорт на служители</h2>

        <p style={{ marginBottom: '20px', color: '#666' }}>
          Импортирайте данни за служители от Excel файл (.xlsx или .xls).
          <br />
          Файлът трябва да съдържа колони: ЕГН, Име, Длъжност, Направление, Ниво, 
          Основна заплата, Допълнително, Надница, Дата на назначаване.
        </p>

        <div style={{ marginBottom: '20px' }}>
          <button onClick={downloadTemplate} className="btn btn-secondary">
            📥 Изтегли примерен файл
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        {result && (
          <div style={{
            background: result.success ? '#e8f5e9' : '#ffebee',
            color: result.success ? '#2e7d32' : '#c62828',
            padding: '15px',
            borderRadius: '6px',
            marginBottom: '20px'
          }}>
            <strong>Резултат от импорта:</strong>
            <ul style={{ marginTop: '10px', marginLeft: '20px' }}>
              <li>Импортирани: {result.imported}</li>
              <li>Актуализирани: {result.updated}</li>
              {result.errors && result.errors.length > 0 && (
                <li>
                  Грешки: {result.errors.length}
                  <ul style={{ marginTop: '5px' }}>
                    {result.errors.slice(0, 5).map((err: string, idx: number) => (
                      <li key={idx} style={{ fontSize: '12px' }}>{err}</li>
                    ))}
                    {result.errors.length > 5 && (
                      <li style={{ fontSize: '12px' }}>... и още {result.errors.length - 5} грешки</li>
                    )}
                  </ul>
                </li>
              )}
            </ul>
          </div>
        )}

        <div
          className="file-upload"
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <input
            id="file-input"
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
          />
          <div style={{ fontSize: '48px', marginBottom: '10px' }}>📁</div>
          {file ? (
            <div>
              <strong>{file.name}</strong>
              <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                {(file.size / 1024).toFixed(1)} KB
              </div>
            </div>
          ) : (
            <div>
              <strong>Кликнете или пуснете файл тук</strong>
              <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                Поддържани формати: .xlsx, .xls
              </div>
            </div>
          )}
        </div>

        {file && (
          <div style={{ marginTop: '20px' }}>
            <button
              onClick={handleUpload}
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Импортиране...' : 'Импортирай данни'}
            </button>
            <button
              onClick={() => {
                setFile(null)
                setResult(null)
                setError('')
              }}
              className="btn btn-secondary"
              style={{ marginLeft: '10px' }}
              disabled={loading}
            >
              Откажи
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Инструкции</h2>
        <ol style={{ paddingLeft: '20px', lineHeight: '1.8' }}>
          <li>Изтеглете примерния файл и го отворете в Excel</li>
          <li>Попълнете данните за служителите според примера</li>
          <li>Запазете файла като .xlsx или .xls</li>
          <li>Качете файла чрез бутона по-горе</li>
          <li>Системата ще импортира автоматично новите служители и ще актуализира съществуващите (по ЕГН)</li>
        </ol>
        
        <div style={{ marginTop: '20px', padding: '15px', background: '#fff3e0', borderRadius: '6px' }}>
          <strong>⚠️ Важно:</strong>
          <ul style={{ marginTop: '10px', paddingLeft: '20px', fontSize: '14px' }}>
            <li>ЕГН е уникален идентификатор - ако вече съществува служител с този ЕГН, неговите данни ще бъдат актуализирани</li>
            <li>Заплатите се въвеждат като числа без валута (напр. 2500)</li>
            <li>Датите трябва да са във формат YYYY-MM-DD (напр. 2020-01-15)</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
