import { useEffect, useState } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function AdminAnalytics() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/analytics/')
      .then(r => setStats(r.data))
      .catch(() => toast.error('Failed to load analytics'))
  }, [])

  if (!stats) return <div style={{ color: 'var(--text-muted)', padding: 20 }}>Loading analytics...</div>

  const completionRate = stats.total_tasks > 0
    ? Math.round((stats.completed_tasks / stats.total_tasks) * 100) : 0

  return (
    <div>
      <div className="page-title">📈 Analytics</div>

      {/* Summary Cards */}
      <div className="stat-grid" style={{ marginBottom: 28 }}>
        <div className="stat-card">
          <div className="stat-num">{stats.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-num" style={{ color: 'var(--success)' }}>{stats.completed_tasks}</div>
          <div className="stat-label">Completed Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-num" style={{ color: 'var(--warning)' }}>{stats.pending_tasks}</div>
          <div className="stat-label">Pending Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-num" style={{ color: 'var(--primary)' }}>{completionRate}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{stats.total_documents}</div>
          <div className="stat-label">Documents Indexed</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{stats.total_users}</div>
          <div className="stat-label">Registered Users</div>
        </div>
      </div>

      {/* Task Progress Bar */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: 16, marginBottom: 16 }}>✅ Task Completion Progress</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, background: 'var(--surface2)', borderRadius: 8, height: 20, overflow: 'hidden' }}>
            <div style={{
              width: `${completionRate}%`,
              height: '100%',
              background: 'var(--success)',
              borderRadius: 8,
              transition: 'width 0.5s ease'
            }} />
          </div>
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--success)', minWidth: 40 }}>{completionRate}%</span>
        </div>
        <div style={{ display: 'flex', gap: 24, marginTop: 12, fontSize: 13, color: 'var(--text-muted)' }}>
          <span>✅ Completed: <strong style={{ color: 'var(--success)' }}>{stats.completed_tasks}</strong></span>
          <span>⏳ Pending: <strong style={{ color: 'var(--warning)' }}>{stats.pending_tasks}</strong></span>
          <span>📋 Total: <strong style={{ color: 'var(--text)' }}>{stats.total_tasks}</strong></span>
        </div>
      </div>

      {/* Top Search Queries Table */}
      <div className="card">
        <h3 style={{ fontSize: 16, marginBottom: 16 }}>🔍 Most Searched Queries</h3>
        {stats.top_queries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
            No search queries yet. Users haven't searched anything.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Query</th>
                  <th>Times Searched</th>
                  <th>Popularity</th>
                </tr>
              </thead>
              <tbody>
                {stats.top_queries.map((q, i) => {
                  const maxCount = stats.top_queries[0].count
                  const pct = Math.round((q.count / maxCount) * 100)
                  return (
                    <tr key={i}>
                      <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td style={{ fontWeight: 500 }}>{q.query}</td>
                      <td><span className="badge badge-completed">{q.count}x</span></td>
                      <td style={{ width: 200 }}>
                        <div style={{ background: 'var(--surface2)', borderRadius: 4, height: 8, overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--primary)', borderRadius: 4 }} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}