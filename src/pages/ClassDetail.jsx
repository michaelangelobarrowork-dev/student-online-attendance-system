import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import './ClassDetail.css'

export default function ClassDetail() {
  const { classId } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [cls, setCls] = useState(null)
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  useEffect(() => {
    fetchClass()
    fetchStudents()
  }, [classId])

  async function fetchClass() {
    const { data } = await supabase.from('classes').select('*, instructors(name, email)').eq('id', classId).single()
    setCls(data)
  }

  async function fetchStudents() {
    const { data } = await supabase.from('enrollments')
      .select('id, created_at, students(id, name, email, student_id)')
      .eq('class_id', classId)
      .order('created_at', { ascending: true })
    setStudents((data || []).map(e => ({ ...e.students, enrolled_at: e.created_at, enrollment_id: e.id })))
    setLoading(false)
  }

  async function removeStudent(enrollmentId) {
    await supabase.from('enrollments').delete().eq('id', enrollmentId)
    fetchStudents()
  }

  async function deleteClass() {
    await supabase.from('attendance').delete().eq('class_id', classId)
    await supabase.from('enrollments').delete().eq('class_id', classId)
    await supabase.from('classes').delete().eq('id', classId)
    navigate('/classes')
  }

  function copyCode() {
    navigator.clipboard.writeText(cls?.class_code || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
  if (!cls) return <div className="error-msg">Class not found.</div>

  const isInstructor = profile?.role === 'instructor'

  return (
    <div className="class-detail fade-in">
      <div className="breadcrumb">
        <Link to="/classes">Classes</Link>
        <span>/</span>
        <span>{cls.class_name}</span>
      </div>

      <div className="class-detail-header">
        <div className="class-detail-avatar">{cls.class_name?.charAt(0).toUpperCase()}</div>
        <div className="class-detail-info">
          <h1>{cls.class_name}</h1>
          {cls.schedule && <div className="class-detail-schedule">🕐 {cls.schedule}</div>}
          {cls.instructors && <div className="class-detail-instructor">👤 {cls.instructors.name}</div>}
        </div>
        <div className="class-detail-actions">
          <div className="code-box" onClick={copyCode} title="Click to copy">
            <span className="code-label">CLASS CODE</span>
            <span className="code-value">{cls.class_code}</span>
            <span className="copy-hint">{copied ? '✓ Copied!' : 'Click to copy'}</span>
          </div>
        </div>
      </div>

      {isInstructor && (
        <div className="action-buttons">
          <Link to={`/classes/${classId}/attendance`} className="btn btn-primary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
            </svg>
            Record Attendance
          </Link>
          <Link to={`/classes/${classId}/report`} className="btn btn-ghost">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10 9 9 9 8 9"/>
            </svg>
            View Report
          </Link>
          <button className="btn btn-danger btn-sm" onClick={() => setShowDeleteModal(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>
            </svg>
            Delete Class
          </button>
        </div>
      )}

      <div className="students-section">
        <div className="section-header-row">
          <h3>Enrolled Students <span className="count-badge">{students.length}</span></h3>
        </div>

        {students.length === 0 ? (
          <div className="empty-state card">
            <div className="empty-icon">🎓</div>
            <h4>No students enrolled</h4>
            <p>Share the class code <strong>{cls.class_code}</strong> with students to enroll them.</p>
          </div>
        ) : (
          <div className="card" style={{ overflow: 'hidden' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Student ID</th>
                  <th>Email</th>
                  <th>Enrolled</th>
                  {isInstructor && <th></th>}
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <tr key={s.id}>
                    <td style={{ color: 'var(--text-3)', width: 40 }}>{i + 1}</td>
                    <td style={{ color: 'var(--text)', fontWeight: 500 }}>{s.name}</td>
                    <td><span className="student-id-tag">{s.student_id || '—'}</span></td>
                    <td>{s.email}</td>
                    <td>{s.enrolled_at ? new Date(s.enrolled_at).toLocaleDateString() : '—'}</td>
                    {isInstructor && (
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => removeStudent(s.enrollment_id)}>
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">Delete Class?</h3>
            <p style={{ color: 'var(--text-2)', marginBottom: 24, fontSize: 14 }}>
              This will permanently delete <strong>{cls.class_name}</strong>, all enrollments, and all attendance records. This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowDeleteModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={deleteClass}>Delete Permanently</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
