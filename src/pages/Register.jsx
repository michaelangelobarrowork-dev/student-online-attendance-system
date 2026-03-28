import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

export default function Register() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    student_id: '',
    instructor_id: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (form.role === 'student' && !form.student_id.trim()) {
      setError('Student ID is required.')
      return
    }
    if (form.role === 'instructor' && !form.instructor_id.trim()) {
      setError('Instructor ID is required.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)
    try {
      await signUp(form)
      setSuccess(true)
      // Redirect to login after 2 seconds
      setTimeout(() => navigate('/login'), 2000)
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-left">
          <div className="auth-brand">
            <div className="auth-logo-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
              </svg>
            </div>
            <span className="auth-brand-name">AttendTrack</span>
          </div>
        </div>
        <div className="auth-right">
          <div className="auth-card fade-in" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 56, marginBottom: 20 }}>✅</div>
            <h2>Account Created!</h2>
            <p className="auth-subtitle" style={{ marginBottom: 16 }}>
              Your account has been successfully created.
            </p>
            <div className="success-msg" style={{ marginBottom: 20 }}>
              Redirecting you to the login page...
            </div>
            <Link to="/login" className="btn btn-primary" style={{ display: 'inline-flex' }}>
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <div className="auth-logo-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
            </svg>
          </div>
          <span className="auth-brand-name">AttendTrack</span>
        </div>
        <div className="auth-hero">
          <h1>Join the<br /><span className="accent-text">smart way</span><br />to attend.</h1>
          <p>Register as an instructor to manage classes, or as a student to join and track your attendance.</p>
        </div>
        <div className="auth-features">
          {[
            'School-issued IDs are verified for uniqueness',
            'Separate accounts for instructors & students',
            'Secure role-based access control',
          ].map((f, i) => (
            <div key={i} className="auth-feature-item">
              <div className="auth-feature-dot" />
              <span>{f}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card fade-in">
          <h2>Create account</h2>
          <p className="auth-subtitle">Get started in seconds</p>

          <form onSubmit={handleSubmit} className="auth-form">
            {error && <div className="error-msg">{error}</div>}

            {/* Role selector */}
            <div className="input-group">
              <label>I am a...</label>
              <div className="role-selector">
                {['student', 'instructor'].map(r => (
                  <button
                    key={r}
                    type="button"
                    className={`role-btn ${form.role === r ? 'active' : ''}`}
                    onClick={() => setForm(prev => ({ ...prev, role: r }))}
                  >
                    {r === 'student' ? '🎓' : '📋'} {r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group">
              <label>Full Name</label>
              <input
                name="name"
                type="text"
                className="input-field"
                placeholder="e.g. Juan dela Cruz"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="input-group">
              <label>Email</label>
              <input
                name="email"
                type="email"
                className="input-field"
                placeholder="you@email.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            {/* Conditional ID field */}
            {form.role === 'student' ? (
              <div className="input-group">
                <label>Student ID <span className="id-hint">(school-issued, must be unique)</span></label>
                <input
                  name="student_id"
                  type="text"
                  className="input-field"
                  placeholder="e.g. 2024-00123"
                  value={form.student_id}
                  onChange={handleChange}
                  required
                />
              </div>
            ) : (
              <div className="input-group">
                <label>Instructor ID <span className="id-hint">(school-issued, must be unique)</span></label>
                <input
                  name="instructor_id"
                  type="text"
                  className="input-field"
                  placeholder="e.g. INST-2024-001"
                  value={form.instructor_id}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <div className="input-group">
              <label>Password</label>
              <input
                name="password"
                type="password"
                className="input-field"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange}
                required
                minLength={6}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading}
              style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
            >
              {loading ? <><span className="spinner" />Creating account...</> : 'Create Account'}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
