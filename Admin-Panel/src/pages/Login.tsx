import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'
import './Login.css'

const Login = () => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // Redirect if already authenticated
  if (isAuthenticated) {
    navigate('/loan-requests')
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!username || !password) {
      setError('Please enter both username and password')
      return
    }

    setIsLoading(true)

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500))

    const success = login(username, password)

    if (success) {
      navigate('/loan-requests')
    } else {
      setError('Invalid username or password')
    }

    setIsLoading(false)
  }

  return (
    <div className="login-split-screen">
      {/* LEFT PANEL - BRANDING */}
      <div className="login-left-panel">
        <div className="left-panel-content centered">
          <div className="brand-display-large">
            <div className="logo-container-large">
              <img src="/Retail_Billing.jpg" alt="Retail Billing Logo" className="logo-image-large" />
            </div>
            <h1 className="brand-title-large">Retail Billing</h1>
            <p className="brand-tagline">Admin Control Panel</p>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL - FORM */}
      <div className="login-right-panel">
        <div className="form-container">
          <div className="form-header">
            <h2>Welcome Back</h2>
            <p>Enter your username and password to access your account.</p>
          </div>

          <form className="modern-form" onSubmit={handleSubmit}>
            {error && (
              <div className="error-alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="user@company.com"
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="password-input-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-options">
              <label className="checkbox-frame">
                <input type="checkbox" className="hidden-checkbox" />
                <span className="styled-checkbox"></span>
                <span>Remember Me</span>
              </label>
            </div>

            <button
              type="submit"
              className="submit-button"
              disabled={isLoading}
            >
              {isLoading ? 'Logging In...' : 'Log In'}
            </button>
          </form>

        </div>
      </div>
    </div>
  )
}

export default Login
