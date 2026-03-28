import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { format, parseISO } from 'date-fns'
import './ReportPage.css'

const STATUSES = ['Present', 'Late', 'Absent', 'Excused']

export default function ReportPage() {
  const { classId } = useParams()
  const [cls, setCls] = useState(null)
  const [students, setStudents] = useState([])
  const [attendanceData, setAttendanceData] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterStudent, setFilterStudent] = useState('')
  const [filterDateFrom, setFilterDateFrom] = useState('')
  const [filterDateTo, setFilterDateTo] = useState('')

  useEffect(() => { fetchAll() }, [classId])

  async function fetchAll() {
    const { data: clsData } = await supabase.from('classes').select('*').eq('id', classId).single()
    setCls(clsData)

    const { data: enrollData } = await supabase.from('enrollments')
      .select('students(id, name, email, student_id)')
      .eq('class_id', classId)
    setStudents((enrollData || []).map(e => e.students).filter(Boolean))

    const { data: att } = await supabase.from('attendance')
      .select('student_id, date, status, note')
      .eq('class_id', classId)
      .order('date', { ascending: false })
    setAttendanceData(att || [])
    setLoading(false)
  }

  // Filter logic
  const filteredAtt = attendanceData.filter(a => {
    if (filterStudent && a.student_id !== filterStudent) return false
    if (filterDateFrom && a.date < filterDateFrom) return false
    if (filterDateTo && a.date > filterDateTo) return false
    return true
  })

  // Build per-student summary
  const studentMap = Object.fromEntries(students.map(s => [s.id, s]))
  const summaryMap = {}
  students.forEach(s => {
    summaryMap[s.id] = { Present: 0, Late: 0, Absent: 0, Excused: 0 }
  })
  filteredAtt.forEach(a => {
    if (summaryMap[a.student_id]) summaryMap[a.student_id][a.status] = (summaryMap[a.student_id][a.status] || 0) + 1
  })

  // Unique dates
  const allDates = [...new Set(filteredAtt.map(a => a.date))].sort((a, b) => b.localeCompare(a))

  // Total counts
  const totals = STATUSES.reduce((acc, s) => {
    acc[s] = filteredAtt.filter(a => a.status === s).length
    return acc
  }, {})

  function downloadCSV() {
    const filtered = filterStudent ? students.filter(s => s.id === filterStudent) : students
    const rows = [
      ['Student Name', 'Student ID', 'Email', 'Present', 'Late', 'Absent', 'Excused', 'Total Sessions', 'Attendance Rate (%)']
    ]
    filtered.forEach(s => {
      const sm = summaryMap[s.id] || {}
      const total = STATUSES.reduce((a, st) => a + (sm[st] || 0), 0)
      const rate = total > 0 ? (((sm.Present || 0) / total) * 100).toFixed(1) : '0.0'
      rows.push([s.name, s.student_id || '', s.email, sm.Present || 0, sm.Late || 0, sm.Absent || 0, sm.Excused || 0, total, rate])
    })
    // Detail rows
    rows.push([])
    rows.push(['--- DETAILED RECORDS ---'])
    rows.push(['Date', 'Student Name', 'Student ID', 'Status', 'Note'])
    filteredAtt.forEach(a => {
      const s = studentMap[a.student_id]
      if (!s) return
      rows.push([a.date, s.name, s.student_id || '', a.status, a.note || ''])
    })

    const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${cls?.class_name || 'attendance'}_report_${format(new Date(), 'yyyy-MM-dd')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>

  return (
    <div className="report-page fade-in">
      <div className="breadcrumb">
        <Link to="/classes">Classes</Link>
        <span>/</span>
        <Link to={`/classes/${classId}`}>{cls?.class_name}</Link>
        <span>/</span>
        <span>Report</span>
      </div>

      <div className="report-header">
        <div>
          <h1>Attendance Report</h1>
          <p style={{ color: 'var(--text-3)', fontSize: 14, marginTop: 4 }}>{cls?.class_name}</p>
        </div>
        <button className="btn btn-primary" onClick={downloadCSV}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Export CSV
        </button>
      </div>

      {/* Totals */}
      <div className="report-totals">
        {STATUSES.map(s => (
          <div key={s} className={`total-card total-${s.toLowerCase()}`}>
            <div className="total-num">{totals[s]}</div>
            <div className="total-label">Total {s}</div>
          </div>
        ))}
        <div className="total-card total-all">
          <div className="total-num">{filteredAtt.length}</div>
          <div className="total-label">Total Records</div>
        </div>
      </div>

      {/* Filters */}
      <div className="report-filters card">
        <div className="filter-row">
          <div className="input-group" style={{ flex: 1, minWidth: 160 }}>
            <label>Filter by Student</label>
            <select className="input-field" value={filterStudent} onChange={e => setFilterStudent(e.target.value)}>
              <option value="">All Students</option>
              {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="input-group" style={{ flex: 1, minWidth: 150 }}>
            <label>Date From</label>
            <input type="date" className="input-field" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} />
          </div>
          <div className="input-group" style={{ flex: 1, minWidth: 150 }}>
            <label>Date To</label>
            <input type="date" className="input-field" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} />
          </div>
          <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-end' }}
            onClick={() => { setFilterStudent(''); setFilterDateFrom(''); setFilterDateTo('') }}>
            Clear
          </button>
        </div>
      </div>

      {/* Student Summary Table */}
      <div className="report-section">
        <h3 className="section-title">Student Summary</h3>
        <div className="card" style={{ overflow: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>ID</th>
                <th style={{ color: 'var(--green)' }}>Present</th>
                <th style={{ color: 'var(--amber)' }}>Late</th>
                <th style={{ color: 'var(--red)' }}>Absent</th>
                <th style={{ color: 'var(--purple)' }}>Excused</th>
                <th>Sessions</th>
                <th>Rate</th>
              </tr>
            </thead>
            <tbody>
              {(filterStudent ? students.filter(s => s.id === filterStudent) : students).map(s => {
                const sm = summaryMap[s.id] || {}
                const total = STATUSES.reduce((a, st) => a + (sm[st] || 0), 0)
                const rate = total > 0 ? ((sm.Present || 0) / total * 100).toFixed(1) : '0.0'
                const rateNum = parseFloat(rate)
                return (
                  <tr key={s.id}>
                    <td style={{ color: 'var(--text)', fontWeight: 500 }}>{s.name}</td>
                    <td><span className="student-id-tag">{s.student_id || '—'}</span></td>
                    <td style={{ color: 'var(--green)', fontWeight: 600 }}>{sm.Present || 0}</td>
                    <td style={{ color: 'var(--amber)', fontWeight: 600 }}>{sm.Late || 0}</td>
                    <td style={{ color: 'var(--red)', fontWeight: 600 }}>{sm.Absent || 0}</td>
                    <td style={{ color: 'var(--purple)', fontWeight: 600 }}>{sm.Excused || 0}</td>
                    <td>{total}</td>
                    <td>
                      <div className="rate-bar-wrap">
                        <div className="rate-bar" style={{ '--rate': `${rate}%`, '--color': rateNum >= 75 ? 'var(--green)' : rateNum >= 50 ? 'var(--amber)' : 'var(--red)' }} />
                        <span className="rate-text" style={{ color: rateNum >= 75 ? 'var(--green)' : rateNum >= 50 ? 'var(--amber)' : 'var(--red)' }}>{rate}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Records */}
      <div className="report-section">
        <h3 className="section-title">Detailed Records <span style={{ color: 'var(--text-3)', fontWeight: 400, fontSize: 14 }}>({filteredAtt.length} records)</span></h3>
        {filteredAtt.length === 0 ? (
          <div className="empty-state card"><div className="empty-icon">📋</div><h4>No records found</h4><p>No attendance has been recorded yet, or try adjusting filters.</p></div>
        ) : (
          <div className="card" style={{ overflow: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr><th>Date</th><th>Student</th><th>Student ID</th><th>Status</th><th>Note</th></tr>
              </thead>
              <tbody>
                {filteredAtt.map((a, i) => {
                  const s = studentMap[a.student_id]
                  return (
                    <tr key={i}>
                      <td style={{ whiteSpace: 'nowrap' }}>{format(parseISO(a.date), 'MMM d, yyyy')}</td>
                      <td style={{ color: 'var(--text)', fontWeight: 500 }}>{s?.name || '—'}</td>
                      <td><span className="student-id-tag">{s?.student_id || '—'}</span></td>
                      <td><span className={`badge badge-${a.status.toLowerCase()}`}>{a.status}</span></td>
                      <td style={{ fontSize: 13, color: 'var(--text-3)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.note || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
