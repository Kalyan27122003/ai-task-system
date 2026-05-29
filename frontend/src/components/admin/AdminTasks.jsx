import { useEffect, useState } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function AdminTasks() {
  const [tasks, setTasks] = useState([])
  const [users, setUsers] = useState([])
  const [filter, setFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', assigned_to: '' })
  const [loading, setLoading] = useState(false)

  const fetchTasks = (status = '') => {
    const params = status ? `?status=${status}` : ''
    api.get(`/tasks/${params}`).then(r => setTasks(r.data)).catch(() => toast.error('Failed to load tasks'))
  }

  useEffect(() => {
    fetchTasks()
    api.get('/auth/users').then(r => setUsers(r.data)).catch(() => {})
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/tasks/', {
        title: form.title,
        description: form.description,
        assigned_to: form.assigned_to ? parseInt(form.assigned_to) : null,
      })
      toast.success('Task created!')
      setShowModal(false)
      setForm({ title: '', description: '', assigned_to: '' })
      fetchTasks(filter)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create task')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this task?')) return
    try {
      await api.delete(`/tasks/${id}`)
      toast.success('Task deleted')
      fetchTasks(filter)
    } catch {
      toast.error('Delete failed')
    }
  }

  return (
    <div>
      <div className="page-title">
        ✅ Task Management
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Task</button>
      </div>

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

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Title</th><th>Assigned To</th><th>Status</th><th>Created</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(t => (
              <tr key={t.id}>
                <td>#{t.id}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{t.title}</div>
                  {t.description && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.description}</div>}
                </td>
                <td>{t.assigned_username || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                <td><span className={`badge badge-${t.status}`}>{t.status}</span></td>
                <td style={{ fontSize: 12 }}>{new Date(t.created_at).toLocaleDateString()}</td>
                <td>
                  <button className="btn btn-danger" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => handleDelete(t.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {tasks.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No tasks found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-title">Create New Task</div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Title *</label>
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required placeholder="Task title" />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description" />
              </div>
              <div className="form-group">
                <label>Assign To</label>
                <select value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })}>
                  <option value="">— Unassigned —</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Creating...' : 'Create Task'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
