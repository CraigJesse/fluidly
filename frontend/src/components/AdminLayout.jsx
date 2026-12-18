import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks'
import logo from '../assets/logo/logo-white.svg'

const links = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/inventory', label: 'Blood inventory' },
  { to: '/admin/requests', label: 'Patient requests' },
  { to: '/admin/donations', label: 'Donation records' },
  { to: '/admin/accounts', label: 'Accounts' },
  { to: '/admin/database', label: 'Database' },
  { to: '/admin/drives', label: 'Donation drives' },
  { to: '/admin/content', label: 'Bank details and news' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()

  useEffect(() => window.scrollTo(0, 0), [location.pathname])

  async function signOut() {
    if (!window.confirm('Are you sure you want to log out?')) return
    try {
      await logout()
      window.location.assign('/')
    } catch {
      window.alert('Could not log out. Check that the server is running and try again.')
    }
  }

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <a href="/" className="sidebar-brand" aria-label="Fluidly home">
          <img src={logo} alt="Fluidly" />
          <span>Admin portal</span>
        </a>
        <nav className="sidebar-nav" aria-label="Admin navigation">
          {links.map((item) => (
            <a
              key={item.to}
              href={item.to}
              className={`sidebar-link${(item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)) ? ' active' : ''}`}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <button type="button" className="sidebar-logout" onClick={signOut}>Sign out</button>
      </aside>
      <div className="admin-main">
        <header className="page-header">
          <div>
            <p className="page-subtitle">Blood Donation and Matching System</p>
          </div>
          <div className="user-chip">
            <div className="user-avatar" aria-hidden="true">{user?.name?.slice(0, 1) || 'A'}</div>
            <div>
              <p className="user-name">{user?.name || 'Administrator'}</p>
              <p className="user-role">Blood bank administrator</p>
            </div>
          </div>
        </header>
        <main className="admin-content"><Outlet /></main>
      </div>
    </div>
  )
}
