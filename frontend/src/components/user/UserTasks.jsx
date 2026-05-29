import { useEffect, useState } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function UserTasks() {
  const [tasks, setTasks] = useState([])
  const [filter, setFilter] = useState('')
  const [updating, setUpdating] = useState(null)

  const fetchTasks = (status = '') => {
    const params = status ? `?status=${status}` : ''
    api.get(`/tasks/${params}`).then(r => setTasks(r.data)).catch(() => toast.error('Failed to load tasks'))
  }

  useEffect(() => { fetchTasks() }, [])

  const markComplete = async (taskId) => {
    setUpdating(taskId)
    try {
      await api.patch(`/tasks/${taskId}`, { status: 'completed' })
      toast.success('Task marked as completed!')
      fetchTasks(filter)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed')
    } finally {
      setUpdating(null)
    }
  }

  const markPending = async (taskId) => {
    setUpdating(taskId)
    try {
      await api.patch(`/tasks/${taskId}`, { status: 'pending' })
      toast.success('Task marked as pending')
      fetchTasks(filter)
    } catch (err) {
      toast.error('Update failed')
    } finally {
      setUpdating(null)
    }
  }

  return (
    <div>
      <div className="page-title">✅ My Tasks</div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        {['', 'pending', 'completed'].map(s => (
          <button
            key={s}
            className={`btn btn-ghost ${filter === s ? 'btn-primary' : ''}`}
            onClick={() => { setFilter(s); fetchTasks(s) }}
          >
            {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {tasks.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
          No tasks assigned to you yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {tasks.map(t => (
            <div key={t.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{t.title}</div>
                {t.description && <div style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 8 }}>{t.description}</div>}
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <span className={`badge badge-${t.status}`}>{t.status}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Created: {new Date(t.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div>
                {t.status === 'pending' ? (
                  <button
                    className="btn btn-success"
                    disabled={updating === t.id}
                    onClick={() => markComplete(t.id)}
                  >
                    {updating === t.id ? '...' : '✓ Mark Complete'}
                  </button>
                ) : (
                  <button
                    className="btn btn-ghost"
                    disabled={updating === t.id}
                    onClick={() => markPending(t.id)}
                  >
                    {updating === t.id ? '...' : '↩ Mark Pending'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
