import { useEffect, useState } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    api.get('/analytics/')
      .then(r => setStats(r.data))
      .catch(err => {
        if (err.response?.status !== 401) {
          toast.error('Failed to load analytics')
          setError(true)
        }
      })
  }, [])

  if (error) return (
    <div>
      <div className="page-title">📊 Dashboard</div>
      <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--danger)' }}>
        ❌ Failed to load analytics. Make sure you are logged in as admin.
      </div>
    </div>
  )

  if (!stats) return (
    <div>
      <div className="page-title">📊 Dashboard</div>
      <div style={{ color: 'var(--text-muted)', padding: 20 }}>Loading analytics...</div>
    </div>
  )

  const completionRate = stats.total_tasks > 0
    ? Math.round((stats.completed_tasks / stats.total_tasks) * 100)
    : 0

  return (
    <div>
      <div className="page-title">📊 Dashboard</div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-num">{stats.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-num" style={{ color: 'var(--success)' }}>{stats.completed_tasks}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-num" style={{ color: 'var(--warning)' }}>{stats.pending_tasks}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-num" style={{ color: 'var(--primary)' }}>{completionRate}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{stats.total_documents}</div>
          <div className="stat-label">Documents</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{stats.total_users}</div>
          <div className="stat-label">Users</div>
        </div>
      </div>

      {stats.top_queries.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: 16, fontSize: 16 }}>🔍 Most Searched Queries</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>Query</th><th>Times Searched</th></tr>
              </thead>
              <tbody>
                {stats.top_queries.map((q, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{q.query}</td>
                    <td><span className="badge badge-completed">{q.count}x</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {stats.top_queries.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
          No search queries yet. Upload documents and let users start searching!
        </div>
      )}
    </div>
  )
}