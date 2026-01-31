import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { FiCreditCard, FiFileText, FiDownload, FiLogOut, FiMenu, FiX, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { useState, useEffect } from 'react'
import './Layout.css'

const Layout = () => {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    // Get saved state from localStorage
    const saved = localStorage.getItem('sidebarCollapsed')
    return saved ? JSON.parse(saved) : false
  })

  useEffect(() => {
    // Save collapsed state to localStorage
    localStorage.setItem('sidebarCollapsed', JSON.stringify(sidebarCollapsed))
  }, [sidebarCollapsed])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { to: '/loan-requests', icon: FiCreditCard, label: 'Loan Requests' },
    { to: '/transactions', icon: FiFileText, label: 'Transactions' },
    { to: '/csv-history', icon: FiDownload, label: 'Weekly Reports' },
  ]

  return (
    <>
      <header className="mobile-header">
        <button
          className="menu-toggle"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? <FiX size={24} /> : <FiMenu size={24} />}
        </button>
        <div className="header-logo">
          <img src="/Retail_Billing.jpg" alt="Retail Billing" className="header-logo-image" />
          <span>Admin Panel</span>
        </div>
      </header>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div
        className="layout"
        onTouchStart={(e) => {
          if (sidebarOpen) {
            const touch = e.touches[0];
            (window as any).sidebarStartX = touch.clientX;
          }
        }}
        onTouchMove={(e) => {
          if (sidebarOpen && (window as any).sidebarStartX) {
            const touch = e.touches[0];
            const diff = (window as any).sidebarStartX - touch.clientX;
            if (diff > 50) { // Swiped left
              setSidebarOpen(false);
              (window as any).sidebarStartX = null;
            }
          }
        }}
      >
        <aside className={`sidebar ${sidebarOpen ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
          <div className="sidebar-header">
            <div className="logo">
              <img src="/Retail_Billing.jpg" alt="Retail Billing" className="logo-image" />
              <div className="logo-text">
                <span className="logo-title">Retail Billing</span>
                <span className="logo-subtitle">Admin Panel</span>
              </div>
            </div>
            <button
              className="sidebar-toggle"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? <FiChevronRight size={20} /> : <FiChevronLeft size={20} />}
            </button>
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
                onClick={() => setSidebarOpen(false)}
                title={sidebarCollapsed ? item.label : ''}
              >
                <span className="nav-icon-wrapper">
                  <item.icon size={20} />
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="sidebar-footer">
            <button
              className="logout-btn"
              onClick={handleLogout}
              title={sidebarCollapsed ? 'Logout' : ''}
            >
              <span className="nav-icon-wrapper">
                <FiLogOut size={20} />
              </span>
              <span>Logout</span>
            </button>
          </div>
        </aside>

        <main className={`main-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
          <Outlet />
        </main>
      </div>
    </>
  )
}

export default Layout
