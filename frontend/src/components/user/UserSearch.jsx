import { useState } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function UserSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!query.trim()) return

    setLoading(true)
    setSearched(true)
    try {
      const res = await api.post('/search/', { query: query.trim(), top_k: 5 })
      setResults(res.data.results)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Search failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-title">🔍 Search Knowledge Base</div>
      <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontSize: 14 }}>
        Use AI-powered semantic search to find relevant information from uploaded documents.
      </p>

      <div className="card" style={{ marginBottom: 24 }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 12 }}>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Ask anything about the documents... e.g. 'What is the refund policy?'"
            style={{ flex: 1 }}
            required
          />
          <button className="btn btn-primary" disabled={loading} style={{ whiteSpace: 'nowrap' }}>
            {loading ? 'Searching...' : '🔍 Search'}
          </button>
        </form>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🤖</div>
          <div>Running semantic similarity search...</div>
        </div>
      )}

      {!loading && searched && results !== null && (
        <div>
          {results.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              No relevant documents found for "{query}". Try different keywords.
            </div>
          ) : (
            <>
              <div style={{ marginBottom: 12, color: 'var(--text-muted)', fontSize: 13 }}>
                Found {results.length} result(s) for "<strong style={{ color: 'var(--text)' }}>{query}</strong>"
              </div>
              {results.map((r, i) => (
                <div key={i} className="search-result-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ fontWeight: 700 }}>📄 {r.title}</div>
                    <span className="search-score">
                      {Math.round(r.score * 100)}% match
                    </span>
                  </div>
                  <div style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    {r.content_snippet}
                    {r.content_snippet.length >= 300 && '...'}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}
