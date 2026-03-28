# 📘 AttendTrack — Student Attendance System

A modern, web-based student attendance management system built with **React + Vite** and powered by **Supabase**.

---

## ✨ Features

- 🔐 **Authentication** — Secure sign-up / login with role-based access (Instructor / Student)
- 📚 **Class Management** — Create classes, generate unique class codes, manage students
- 🎓 **Student Enrollment** — Students join classes using a 6-character class code
- ✅ **Attendance Recording** — Mark Present, Late, Absent, or Excused (with notes) per session
- 📊 **Reports & Export** — View per-student summaries, attendance rates, and export to CSV
- 📱 **Responsive** — Works on mobile and desktop

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) account (free tier works)

---

### 1. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. In your project dashboard, go to **SQL Editor**.
3. Paste the contents of `supabase-schema.sql` and click **Run**.
4. Go to **Project Settings → API** and copy:
   - **Project URL**
   - **anon public key**

---

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

---

### 3. Install & Run

```bash
npm install
npm run dev
```

Visit `http://localhost:5173`

---

### 4. Build for Production

```bash
npm run build
```

Deploy the `dist/` folder to **Vercel**, Netlify, or any static host.

#### Deploy to Vercel (recommended)

```bash
npm install -g vercel
vercel --prod
```

Add your environment variables in the Vercel dashboard under **Settings → Environment Variables**.

---

## 🗂️ Project Structure

```
src/
├── context/
│   └── AuthContext.jsx       # Auth state & helpers
├── lib/
│   └── supabase.js           # Supabase client
├── components/
│   ├── Layout.jsx            # Sidebar + nav shell
│   └── Layout.css
├── pages/
│   ├── Login.jsx             # Sign in page
│   ├── Register.jsx          # Sign up page
│   ├── Auth.css              # Shared auth styles
│   ├── Dashboard.jsx         # Home dashboard
│   ├── Dashboard.css
│   ├── Classes.jsx           # Class list + create/join modals
│   ├── Classes.css
│   ├── ClassDetail.jsx       # Class info + student roster
│   ├── ClassDetail.css
│   ├── AttendancePage.jsx    # Record attendance
│   ├── AttendancePage.css
│   ├── ReportPage.jsx        # View & export reports
│   └── ReportPage.css
├── App.jsx                   # Routes
├── main.jsx                  # Entry point
└── index.css                 # Global styles & design tokens
```

---

## 👥 User Roles

### Instructor
- Create and manage classes
- View enrolled students
- Record attendance (Present / Late / Absent / Excused)
- Generate and export attendance reports as CSV

### Student
- Register with Student ID
- Join classes using a class code
- View enrolled classes

---

## 🗄️ Database Tables

| Table | Description |
|---|---|
| `users` | Extended user profiles (name, role, student_id) |
| `classes` | Classes created by instructors |
| `enrollments` | Student–class relationships |
| `attendance` | Attendance records per student per date |

---

## 🔐 Security

Row Level Security (RLS) is enabled on all tables:
- Instructors can only modify their own classes and attendance records
- Students can only enroll themselves
- All authenticated users can read data needed for the app to function

---

## 📈 Future Enhancements

- QR code-based attendance scanning
- Email notifications for absent students
- Advanced analytics charts
- PDF report export
- Real-time attendance updates

---

## 🛠️ Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite |
| Routing | React Router v6 |
| Backend / DB | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Styling | Pure CSS with CSS variables |
| CSV Export | Native JavaScript |
| Dates | date-fns |
| Hosting | Vercel (recommended) |
