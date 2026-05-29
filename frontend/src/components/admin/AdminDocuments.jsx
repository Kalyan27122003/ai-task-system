import { useEffect, useState, useRef } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function AdminDocuments() {
  const [docs, setDocs] = useState([])
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const fileRef = useRef()

  const fetchDocs = async () => {
    setLoadError(false)
    try {
      const r = await api.get('/documents/')
      setDocs(r.data)
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to load documents'
      toast.error(msg)
      setLoadError(true)
    }
  }

  useEffect(() => { fetchDocs() }, [])

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) return toast.error('Please select a file')
    if (!title.trim()) return toast.error('Please enter a title')

    const ext = file.name.split('.').pop().toLowerCase()
    if (!['txt', 'pdf'].includes(ext)) {
      return toast.error('Only .txt and .pdf files are supported')
    }

    const formData = new FormData()
    formData.append('title', title.trim())
    formData.append('file', file)

    setUploading(true)
    try {
      await api.post('/documents/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000, // 60s — embedding takes time
      })
      toast.success('✅ Document uploaded and indexed for AI search!')
      setTitle('')
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
      fetchDocs()
    } catch (err) {
      const msg = err.response?.data?.detail || 'Upload failed'
      toast.error(msg)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id, docTitle) => {
    if (!confirm(`Delete "${docTitle}"? It will be removed from the knowledge base.`)) return
    try {
      await api.delete(`/documents/${id}`)
      toast.success('Document deleted')
      fetchDocs()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Delete failed')
    }
  }

  return (
    <div>
      <div className="page-title">📄 Document Management</div>

      {/* Upload Form */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16, fontSize: 16 }}>Upload New Document</h3>
        <form onSubmit={handleUpload}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Document Title *</label>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Company Policy v2"
                required
                disabled={uploading}
              />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>File (.txt or .pdf) *</label>
              <input
                type="file"
                accept=".txt,.pdf"
                ref={fileRef}
                onChange={e => setFile(e.target.files[0])}
                disabled={uploading}
              />
            </div>
          </div>
          <button
            className="btn btn-primary"
            style={{ marginTop: 16 }}
            disabled={uploading || !file || !title.trim()}
            type="submit"
          >
            {uploading ? '⏳ Uploading & Indexing...' : '⬆ Upload Document'}
          </button>
          {uploading && (
            <p style={{ fontSize: 12, color: 'var(--warning)', marginTop: 8 }}>
              ⏳ Creating AI embeddings... this may take 10-30 seconds for the first upload.
            </p>
          )}
          {!uploading && (
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
              Document text will be converted to embeddings automatically for AI search.
            </p>
          )}
        </form>
      </div>

      {/* Documents Table */}
      <div className="card table-wrap">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 16 }}>Uploaded Documents ({docs.length})</h3>
          <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={fetchDocs}>↻ Refresh</button>
        </div>

        {loadError ? (
          <div style={{ textAlign: 'center', padding: 32, color: 'var(--danger)' }}>
            ❌ Failed to load documents.{' '}
            <button className="btn btn-ghost" style={{ fontSize: 13 }} onClick={fetchDocs}>Try again</button>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Filename</th>
                <th>Uploaded</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {docs.map(d => (
                <tr key={d.id}>
                  <td>#{d.id}</td>
                  <td style={{ fontWeight: 600 }}>{d.title}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.filename}</td>
                  <td style={{ fontSize: 12 }}>{new Date(d.created_at).toLocaleDateString()}</td>
                  <td>
                    <button
                      className="btn btn-danger"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      onClick={() => handleDelete(d.id, d.title)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {docs.length === 0 && !loadError && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    No documents uploaded yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}