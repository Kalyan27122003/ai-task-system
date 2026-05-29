import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/common/Layout'
import Login from './pages/Login'
import AdminDashboard from './components/admin/AdminDashboard'
import AdminTasks from './components/admin/AdminTasks'
import AdminDocuments from './components/admin/AdminDocuments'
import AdminUsers from './components/admin/AdminUsers'
import AdminAnalytics from './components/admin/AdminAnalytics'
import UserTasks from './components/user/UserTasks'
import UserSearch from './components/user/UserSearch'
import './styles.css'

function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--text-muted)' }}>
      Loading...
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/user/tasks'} replace />
  }
  return <Layout>{children}</Layout>
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/user/tasks'} /> : <Login />}
      />

      {/* Admin routes */}
      <Route path="/admin/dashboard" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/tasks"     element={<ProtectedRoute requiredRole="admin"><AdminTasks /></ProtectedRoute>} />
      <Route path="/admin/documents" element={<ProtectedRoute requiredRole="admin"><AdminDocuments /></ProtectedRoute>} />
      <Route path="/admin/users"     element={<ProtectedRoute requiredRole="admin"><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/analytics" element={<ProtectedRoute requiredRole="admin"><AdminAnalytics /></ProtectedRoute>} />

      {/* User routes */}
      <Route path="/user/tasks"  element={<ProtectedRoute requiredRole="user"><UserTasks /></ProtectedRoute>} />
      <Route path="/user/search" element={<ProtectedRoute requiredRole="user"><UserSearch /></ProtectedRoute>} />

      {/* Redirect root */}
      <Route path="/"  element={<Navigate to="/login" replace />} />
      <Route path="*"  element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1a1a35', color: '#e2e8f0', border: '1px solid #2e2e5c' }
          }}
        />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}