import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else {
        setProfile(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId) {
    // Try instructors table first, then students
    const { data: instructor } = await supabase
      .from('instructors').select('*').eq('id', userId).single()
    if (instructor) {
      setProfile({ ...instructor, role: 'instructor' })
      setLoading(false)
      return
    }
    const { data: student } = await supabase
      .from('students').select('*').eq('id', userId).single()
    if (student) {
      setProfile({ ...student, role: 'student' })
    }
    setLoading(false)
  }

  async function signUp({ email, password, name, role, student_id, instructor_id }) {
    // Check uniqueness before creating auth user
    if (role === 'student') {
      const { data: existing } = await supabase
        .from('students').select('id').eq('student_id', student_id).maybeSingle()
      if (existing) throw new Error('Student ID is already registered. Please check your ID.')
    } else {
      const { data: existing } = await supabase
        .from('instructors').select('id').eq('instructor_id', instructor_id).maybeSingle()
      if (existing) throw new Error('Instructor ID is already registered. Please check your ID.')
    }

    // Check email uniqueness across both tables
    const { data: emailInStudents } = await supabase
      .from('students').select('id').eq('email', email).maybeSingle()
    const { data: emailInInstructors } = await supabase
      .from('instructors').select('id').eq('email', email).maybeSingle()
    if (emailInStudents || emailInInstructors) {
      throw new Error('This email is already registered.')
    }

    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error

    if (data.user) {
      const table = role === 'student' ? 'students' : 'instructors'
      const payload = role === 'student'
        ? { id: data.user.id, name, email, student_id }
        : { id: data.user.id, name, email, instructor_id }

      const { error: profileError } = await supabase.from(table).insert(payload)
      if (profileError) throw profileError

      // Sign out immediately so user is redirected to login
      await supabase.auth.signOut()
    }
    return data
  }

  async function signIn({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
