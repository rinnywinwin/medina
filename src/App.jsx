import { useState, useEffect } from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { auth } from "./firebase"
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged } from "firebase/auth"
import Dashboard from "./Dashboard"
import MosquePage from "./MosquePage"
import LeaderboardPage from "./LeaderboardPage"
import JournalPage from "./JournalPage"

function App() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [message, setMessage] = useState("")
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthLoading(false)
    })
    return () => unsub()
  }, [])

  const handleLogin = async () => {
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (error) {
      setMessage(error.message)
    }
  }

  const handleRegister = async () => {
    try {
      await createUserWithEmailAndPassword(auth, email, password)
    } catch (error) {
      setMessage(error.message)
    }
  }

  if (authLoading) return null

  if (user) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard user={user} />} />
          <Route path="/mosques" element={<MosquePage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f5ede8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Georgia, serif' }}>
      <div style={{ background: '#fffdf9', padding: '40px', borderRadius: '28px', width: '100%', maxWidth: '400px', textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.07)' }}>

        <p style={{ color: '#d4878a', fontSize: '20px', marginBottom: '16px' }}>بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْم</p>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🕌</div>
        <h1 style={{ fontSize: '38px', fontWeight: '800', margin: '0 0 8px 0', background: 'linear-gradient(135deg, #e8878a, #7dba7d)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '3px' }}>Medina</h1>
        <p style={{ color: '#c4a882', marginBottom: '4px', fontSize: '13px', fontStyle: 'italic' }}>"Small deeds done consistently 🤍"</p>
        <p style={{ color: '#d4a0a2', marginBottom: '28px', fontSize: '11px', letterSpacing: '1.5px', textTransform: 'uppercase' }}>Your daily ibadah companion</p>

        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}
          style={{ width: '100%', padding: '14px 16px', marginBottom: '12px', borderRadius: '14px', border: '1.5px solid #f5d5d5', background: '#fff8f8', color: '#7a6060', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }}
        />
        <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          style={{ width: '100%', padding: '14px 16px', marginBottom: '24px', borderRadius: '14px', border: '1.5px solid #f5d5d5', background: '#fff8f8', color: '#7a6060', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }}
        />

        {message && <p style={{ color: '#7a6060', marginBottom: '16px', fontSize: '13px' }}>{message}</p>}

        <button onClick={handleLogin} style={{ width: '100%', padding: '15px', background: 'linear-gradient(135deg, #f0a0a0, #e07878)', color: 'white', border: 'none', borderRadius: '14px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', letterSpacing: '2px', marginBottom: '12px' }}>
          LOGIN
        </button>
        <button onClick={handleRegister} style={{ width: '100%', padding: '15px', background: 'linear-gradient(135deg, #9dcf9d, #70b870)', color: 'white', border: 'none', borderRadius: '14px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', letterSpacing: '2px' }}>
          REGISTER
        </button>

      </div>
    </div>
  )
}

export default App
