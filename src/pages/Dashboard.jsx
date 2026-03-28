import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import './Dashboard.css'

export default function Dashboard() {
  const { profile } = useAuth()
  const [stats, setStats] = useState({ classes: 0, students: 0, sessions: 0 })
  const [recentClasses, setRecentClasses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile) fetchStats()
  }, [profile])

  async function fetchStats() {
    try {
      if (profile.role === 'instructor') {
        const { data: classes } = await supabase
          .from('classes').select('id, class_name, schedule, class_code, created_at')
          .eq('instructor_id', profile.id).order('created_at', { ascending: false }).limit(5)

        const classIds = (classes || []).map(c => c.id)
        let studentCount = 0
        if (classIds.length > 0) {
          const { count } = await supabase.from('enrollments').select('*', { count: 'exact', head: true }).in('class_id', classIds)
          studentCount = count || 0
        }

        let sessionCount = 0
        if (classIds.length > 0) {
          const { data: att } = await supabase.from('attendance').select('date, class_id').in('class_id', classIds)
          const uniq = new Set((att || []).map(a => `${a.class_id}-${a.date}`))
          sessionCount = uniq.size
        }

        setStats({ classes: classes?.length || 0, students: studentCount, sessions: sessionCount })
        setRecentClasses(classes || [])
      } else {
        const { data: enrollments } = await supabase
          .from('enrollments').select('class_id, classes(id, class_name, schedule, class_code)')
          .eq('student_id', profile.id).limit(5)

        const classes = (enrollments || []).map(e => e.classes).filter(Boolean)
        setStats({ classes: classes.length, students: 0, sessions: 0 })
        setRecentClasses(classes)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="dashboard fade-in">
      <div className="dashboard-header">
        <div>
          <p className="greeting">{greeting} 👋</p>
          <h1>{profile?.name || 'User'}</h1>
          <p className="role-tag">{profile?.role === 'instructor' ? 'Instructor Dashboard' : 'Student Dashboard'}</p>
        </div>
        <Link to="/classes" className="btn btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          {profile?.role === 'instructor' ? 'New Class' : 'Join Class'}
        </Link>
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon stat-icon-blue">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
                </svg>
              </div>
              <div>
                <div className="stat-value" style={{ color: 'var(--accent)' }}>{stats.classes}</div>
                <div className="stat-label">{profile?.role === 'instructor' ? 'Classes Created' : 'Classes Joined'}</div>
              </div>
            </div>

            {profile?.role === 'instructor' && (
              <>
                <div className="stat-card">
                  <div className="stat-icon stat-icon-teal">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                      <circle cx="9" cy="7" r="4"/>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                    </svg>
                  </div>
                  <div>
                    <div className="stat-value" style={{ color: 'var(--teal)' }}>{stats.students}</div>
                    <div className="stat-label">Total Students</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon stat-icon-green">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                      <line x1="16" y1="2" x2="16" y2="6"/>
                      <line x1="8" y1="2" x2="8" y2="6"/>
                      <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                  </div>
                  <div>
                    <div className="stat-value" style={{ color: 'var(--green)' }}>{stats.sessions}</div>
                    <div className="stat-label">Attendance Sessions</div>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="recent-section">
            <div className="section-header">
              <h3>Recent Classes</h3>
              <Link to="/classes" className="view-all">View all →</Link>
            </div>
            {recentClasses.length === 0 ? (
              <div className="empty-state card">
                <div className="empty-icon">📚</div>
                <h4>{profile?.role === 'instructor' ? 'No classes yet' : 'No classes joined'}</h4>
                <p>{profile?.role === 'instructor' ? 'Create your first class to get started.' : 'Join a class using a class code.'}</p>
                <Link to="/classes" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
                  {profile?.role === 'instructor' ? 'Create Class' : 'Join Class'}
                </Link>
              </div>
            ) : (
              <div className="classes-grid">
                {recentClasses.map(cls => (
                  <Link to={`/classes/${cls.id}`} key={cls.id} className="class-card card">
                    <div className="class-card-header">
                      <div className="class-color-dot" />
                      <span className="class-code">{cls.class_code}</span>
                    </div>
                    <div className="class-name">{cls.class_name}</div>
                    <div className="class-schedule">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                      </svg>
                      {cls.schedule || 'No schedule set'}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
