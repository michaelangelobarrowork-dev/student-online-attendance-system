import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { format } from 'date-fns'
import './AttendancePage.css'

const STATUSES = ['Present', 'Late', 'Absent', 'Excused']
const STATUS_COLORS = { Present: 'present', Late: 'late', Absent: 'absent', Excused: 'excused' }

export default function AttendancePage() {
  const { classId } = useParams()
  const { profile } = useAuth()
  const [cls, setCls] = useState(null)
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState({}) // { studentId: { status, note } }
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [noteModal, setNoteModal] = useState(null) // studentId

  useEffect(() => { fetchClass() }, [classId])
  useEffect(() => { if (students.length > 0) fetchAttendance() }, [selectedDate, students])

  async function fetchClass() {
    const { data: clsData } = await supabase.from('classes').select('*').eq('id', classId).single()
    setCls(clsData)
    const { data: enrollData } = await supabase.from('enrollments')
      .select('students(id, name, email, student_id)')
      .eq('class_id', classId).order('created_at', { ascending: true })
    setStudents((enrollData || []).map(e => e.students).filter(Boolean))
    setLoading(false)
  }

  async function fetchAttendance() {
    const studentIds = students.map(s => s.id)
    if (!studentIds.length) return
    const { data } = await supabase.from('attendance')
      .select('student_id, status, note')
      .eq('class_id', classId)
      .eq('date', selectedDate)
      .in('student_id', studentIds)

    const map = {}
    students.forEach(s => { map[s.id] = { status: 'Present', note: '' } })
    ;(data || []).forEach(r => { map[r.student_id] = { status: r.status, note: r.note || '' } })
    setAttendance(map)
  }

  function setStatus(studentId, status) {
    setAttendance(prev => ({ ...prev, [studentId]: { ...prev[studentId], status, note: status !== 'Excused' ? '' : prev[studentId]?.note } }))
  }

  function setNote(studentId, note) {
    setAttendance(prev => ({ ...prev, [studentId]: { ...prev[studentId], note } }))
  }

  async function saveAttendance() {
    setSaving(true)
    setSaved(false)
    try {
      // Delete existing for this date/class
      await supabase.from('attendance').delete().eq('class_id', classId).eq('date', selectedDate)

      const records = students.map(s => ({
        class_id: classId,
        student_id: s.id,
        date: selectedDate,
        status: attendance[s.id]?.status || 'Present',
        note: attendance[s.id]?.note || null,
      }))

      const { error } = await supabase.from('attendance').insert(records)
      if (error) throw error
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  function markAll(status) {
    const map = {}
    students.forEach(s => { map[s.id] = { status, note: '' } })
    setAttendance(map)
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>

  const summary = STATUSES.reduce((acc, s) => {
    acc[s] = students.filter(st => attendance[st.id]?.status === s).length
    return acc
  }, {})

  return (
    <div className="attendance-page fade-in">
      <div className="breadcrumb">
        <Link to="/classes">Classes</Link>
        <span>/</span>
        <Link to={`/classes/${classId}`}>{cls?.class_name}</Link>
        <span>/</span>
        <span>Attendance</span>
      </div>

      <div className="attendance-header">
        <div>
          <h1>Record Attendance</h1>
          <p style={{ color: 'var(--text-3)', fontSize: 14, marginTop: 4 }}>{cls?.class_name}</p>
        </div>
        <div className="date-picker-wrap">
          <label style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 4, display: 'block', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Date</label>
          <input
            type="date"
            className="input-field"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            style={{ width: 'auto' }}
          />
        </div>
      </div>

      {/* Summary */}
      <div className="att-summary">
        {STATUSES.map(s => (
          <div key={s} className={`att-summary-item att-${s.toLowerCase()}`}>
            <span className="att-summary-count">{summary[s]}</span>
            <span className="att-summary-label">{s}</span>
          </div>
        ))}
      </div>

      {students.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon">👥</div>
          <h4>No students enrolled</h4>
          <p>Students need to join the class first.</p>
        </div>
      ) : (
        <>
          <div className="bulk-actions">
            <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Mark all as:</span>
            {STATUSES.map(s => (
              <button key={s} className={`badge badge-${s.toLowerCase()}`} onClick={() => markAll(s)} style={{ cursor: 'pointer' }}>{s}</button>
            ))}
          </div>

          <div className="attendance-list">
            {students.map((student, i) => {
              const att = attendance[student.id] || { status: 'Present', note: '' }
              return (
                <div key={student.id} className="att-row card">
                  <div className="att-student-info">
                    <div className="att-num">{i + 1}</div>
                    <div className="att-avatar">{student.name?.charAt(0).toUpperCase()}</div>
                    <div>
                      <div className="att-name">{student.name}</div>
                      <div className="att-id">{student.student_id || student.email}</div>
                    </div>
                  </div>
                  <div className="att-controls">
                    <div className="status-buttons">
                      {STATUSES.map(s => (
                        <button
                          key={s}
                          className={`status-btn status-btn-${s.toLowerCase()} ${att.status === s ? 'active' : ''}`}
                          onClick={() => setStatus(student.id, s)}
                        >{s}</button>
                      ))}
                    </div>
                    {att.status === 'Excused' && (
                      <button className="note-btn" onClick={() => setNoteModal(student.id)}>
                        {att.note ? '📝 Note added' : '+ Add note'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="save-bar">
            {saved && <span className="success-msg" style={{ padding: '8px 14px' }}>✓ Attendance saved!</span>}
            <button className="btn btn-primary btn-lg" onClick={saveAttendance} disabled={saving}>
              {saving ? <><span className="spinner" />Saving...</> : 'Save Attendance'}
            </button>
          </div>
        </>
      )}

      {noteModal && (
        <div className="modal-overlay" onClick={() => setNoteModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">Excused Note</h3>
            <p style={{ fontSize: 14, color: 'var(--text-3)', marginBottom: 16 }}>
              {students.find(s => s.id === noteModal)?.name}
            </p>
            <div className="input-group">
              <label>Reason / Note</label>
              <textarea
                className="input-field"
                rows={4}
                placeholder="Enter reason for excused absence..."
                value={attendance[noteModal]?.note || ''}
                onChange={e => setNote(noteModal, e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn btn-primary" onClick={() => setNoteModal(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
