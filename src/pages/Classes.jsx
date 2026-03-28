import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import './Classes.css'

function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export default function Classes() {
  const { profile } = useAuth()
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showJoinModal, setShowJoinModal] = useState(false)

  useEffect(() => {
    if (profile) fetchClasses()
  }, [profile])

  async function fetchClasses() {
    setLoading(true)
    try {
      if (profile.role === 'instructor') {
        const { data } = await supabase.from('classes').select('*, enrollments(count)')
          .eq('instructor_id', profile.id).order('created_at', { ascending: false })
        setClasses(data || [])
      } else {
        const { data } = await supabase.from('enrollments')
          .select('class_id, classes(*, instructors(name))')
          .eq('student_id', profile.id)
        setClasses((data || []).map(e => e.classes).filter(Boolean))
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="classes-page fade-in">
      <div className="page-header">
        <div>
          <h1>Classes</h1>
          <p>{profile?.role === 'instructor' ? 'Manage your classes' : 'Your enrolled classes'}</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => profile?.role === 'instructor' ? setShowCreateModal(true) : setShowJoinModal(true)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          {profile?.role === 'instructor' ? 'New Class' : 'Join Class'}
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}><div className="spinner" /></div>
      ) : classes.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon">📚</div>
          <h4>{profile?.role === 'instructor' ? 'No classes yet' : 'No classes joined'}</h4>
          <p>{profile?.role === 'instructor' ? 'Create your first class to get started.' : 'Enter a class code to join.'}</p>
        </div>
      ) : (
        <div className="classes-list">
          {classes.map(cls => (
            <Link to={`/classes/${cls.id}`} key={cls.id} className="class-row card">
              <div className="class-row-left">
                <div className="class-avatar">{cls.class_name?.charAt(0).toUpperCase()}</div>
                <div>
                  <div className="class-row-name">{cls.class_name}</div>
                  <div className="class-row-meta">
                    {cls.schedule && <span>🕐 {cls.schedule}</span>}
                    {cls.instructors && <span>👤 {cls.instructors.name}</span>}
                  </div>
                </div>
              </div>
              <div className="class-row-right">
                <span className="class-code">{cls.class_code}</span>
                {profile?.role === 'instructor' && (
                  <span className="student-count">
                    {cls.enrollments?.[0]?.count || 0} students
                  </span>
                )}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showCreateModal && (
        <CreateClassModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => { setShowCreateModal(false); fetchClasses() }}
          profile={profile}
        />
      )}

      {showJoinModal && (
        <JoinClassModal
          onClose={() => setShowJoinModal(false)}
          onJoined={() => { setShowJoinModal(false); fetchClasses() }}
          profile={profile}
        />
      )}
    </div>
  )
}

function CreateClassModal({ onClose, onCreated, profile }) {
  const [form, setForm] = useState({ class_name: '', schedule: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { error } = await supabase.from('classes').insert({
        class_name: form.class_name,
        schedule: form.schedule,
        instructor_id: profile.id,
        class_code: generateCode(),
      })
      if (error) throw error
      onCreated()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">Create New Class</h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && <div className="error-msg">{error}</div>}
          <div className="input-group">
            <label>Class Name</label>
            <input className="input-field" placeholder="e.g. Mathematics 101" value={form.class_name}
              onChange={e => setForm(p => ({ ...p, class_name: e.target.value }))} required />
          </div>
          <div className="input-group">
            <label>Schedule</label>
            <input className="input-field" placeholder="e.g. Mon–Wed 9:00 AM – 10:30 AM" value={form.schedule}
              onChange={e => setForm(p => ({ ...p, schedule: e.target.value }))} />
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" />Creating...</> : 'Create Class'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function JoinClassModal({ onClose, onJoined, profile }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data: cls, error: classErr } = await supabase.from('classes').select('id').eq('class_code', code.trim().toUpperCase()).single()
      if (classErr || !cls) throw new Error('Class not found. Check the class code.')

      const { data: existing } = await supabase.from('enrollments').select('id').eq('class_id', cls.id).eq('student_id', profile.id).single()
      if (existing) throw new Error('You are already enrolled in this class.')

      const { error: enrollErr } = await supabase.from('enrollments').insert({ class_id: cls.id, student_id: profile.id })
      if (enrollErr) throw enrollErr
      onJoined()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">Join a Class</h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && <div className="error-msg">{error}</div>}
          <div className="input-group">
            <label>Class Code</label>
            <input className="input-field" placeholder="Enter 6-character code (e.g. ABC123)"
              value={code} onChange={e => setCode(e.target.value)} required maxLength={6}
              style={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: 18, fontFamily: 'var(--font-display)' }} />
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" />Joining...</> : 'Join Class'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
