import { useNavigate, useLocation } from 'react-router-dom'
// import { useAuth } from '../context/AuthContext'
import { useAuth } from "../../context/AuthContext";


const ADMIN_LINKS = [
  { path: '/admin/dashboard', label: '📊 Dashboard' },
  { path: '/admin/tasks', label: '✅ Tasks' },
  { path: '/admin/documents', label: '📄 Documents' },
  { path: '/admin/users', label: '👥 Users' },
  { path: '/admin/analytics', label: '📈 Analytics' },
]

const USER_LINKS = [
  { path: '/user/tasks', label: '✅ My Tasks' },
  { path: '/user/search', label: '🔍 Search Docs' },
]

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const links = user?.role === 'admin' ? ADMIN_LINKS : USER_LINKS

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-logo">🤖 AI Tasks</div>
        {links.map(link => (
          <button
            key={link.path}
            className={`sidebar-link ${location.pathname === link.path ? 'active' : ''}`}
            onClick={() => navigate(link.path)}
          >
            {link.label}
          </button>
        ))}
        <button className="sidebar-link sidebar-logout" onClick={logout}>
          🚪 Logout ({user?.username})
        </button>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}
