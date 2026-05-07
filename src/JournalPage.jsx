import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { collection, addDoc, query, where, orderBy, getDocs } from "firebase/firestore"
import { db, auth } from "./firebase"

const PROMPTS = [
  "What am I most grateful to Allah for today?",
  "How were my prayers today — was my heart truly present?",
  "Was I patient in a difficult moment today? How can I do better tomorrow?",
  "Did I treat the people around me the way I would want to be treated?",
  "What is one fear or worry I need to surrender to Allah?",
  "Did I remember Allah throughout my day? When did I feel closest to Him?",
  "What is one thing I want to seek forgiveness for, and how will I do better?"
]

function JournalPage() {
  const navigate = useNavigate()
  const [response, setResponse] = useState("")
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [pastEntries, setPastEntries] = useState([])
  const [loadingEntries, setLoadingEntries] = useState(true)

  const today = new Date()
  const dateStr = today.toISOString().split('T')[0]
  const prompt = PROMPTS[today.getDay()] // rotates by day of week

  useEffect(() => {
    const user = auth.currentUser
    if (!user) return

    const q = query(
      collection(db, 'journals'),
      where('uid', '==', user.uid),
      orderBy('timestamp', 'desc')
    )

    getDocs(q).then(snap => {
      setPastEntries(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoadingEntries(false)
    }).catch(() => setLoadingEntries(false))
  }, [saved])

  const handleSave = async () => {
    const user = auth.currentUser
    if (!user || !response.trim()) return

    setSaving(true)
    try {
      await addDoc(collection(db, 'journals'), {
        uid: user.uid,
        prompt,
        response: response.trim(),
        date: dateStr,
        timestamp: new Date()
      })
      setResponse("")
      setSaved(prev => !prev) // trigger re-fetch
    } catch (err) {
      console.error("Failed to save journal:", err)
    }
    setSaving(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fdf0f5', fontFamily: 'Georgia, serif' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '24px' }}>

        {/* Header with Medina logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <div
            onClick={() => navigate('/')}
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <span style={{ fontSize: '22px' }}>🕌</span>
            <span style={{ background: 'linear-gradient(135deg, #e8878a, #7dba7d)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: '20px', fontWeight: '800', letterSpacing: '2px' }}>
              Medina
            </span>
          </div>
          <span style={{ color: '#e8a0b0', fontSize: '16px' }}>›</span>
          <span style={{ color: '#c47a8a', fontSize: '16px', fontWeight: '600' }}>Journal</span>
        </div>

        {/* Today's Prompt Card */}
        <div style={{ background: '#fffafc', borderRadius: '20px', padding: '24px', marginBottom: '16px', boxShadow: '0 4px 16px rgba(232,135,138,0.1)', border: '1.5px solid #f5d5dd' }}>
          <p style={{ color: '#c4a882', fontSize: '11px', margin: '0 0 10px 0', letterSpacing: '1.5px', textTransform: 'uppercase' }}>
            Today's Reflection ✨
          </p>
          <p style={{ color: '#7a5060', fontSize: '17px', fontWeight: '600', margin: '0 0 20px 0', lineHeight: '1.6' }}>
            "{prompt}"
          </p>

          <textarea
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            placeholder="Write your thoughts here..."
            rows={5}
            style={{
              width: '100%',
              padding: '14px 16px',
              borderRadius: '14px',
              border: '1.5px solid #f5c5d0',
              background: '#fff8fa',
              color: '#7a5060',
              fontSize: '14px',
              fontFamily: 'Georgia, serif',
              lineHeight: '1.7',
              resize: 'vertical',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />

          <button
            onClick={handleSave}
            disabled={saving || !response.trim()}
            style={{
              marginTop: '12px',
              padding: '12px 28px',
              background: response.trim() ? 'linear-gradient(135deg, #e8878a, #e8a0b0)' : '#f0d5db',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: response.trim() ? 'pointer' : 'not-allowed',
              fontSize: '14px',
              fontWeight: '700',
              letterSpacing: '1px'
            }}
          >
            {saving ? 'Saving...' : 'Save Entry 🤍'}
          </button>
        </div>

        {/* Past Entries */}
        <div style={{ background: '#fffafc', borderRadius: '20px', padding: '24px', boxShadow: '0 4px 16px rgba(232,135,138,0.08)', border: '1.5px solid #f5d5dd' }}>
          <h2 style={{ color: '#c47a8a', fontSize: '15px', margin: '0 0 16px 0', letterSpacing: '1px' }}>
            📖 Past Entries
          </h2>

          {loadingEntries && <p style={{ color: '#c4a882', fontSize: '13px' }}>Loading...</p>}

          {!loadingEntries && pastEntries.length === 0 && (
            <p style={{ color: '#c4a882', fontSize: '13px' }}>No entries yet. Start your first reflection above 🌸</p>
          )}

          {pastEntries.map(entry => (
            <div key={entry.id} style={{
              borderBottom: '1px solid #f5d5dd',
              paddingBottom: '16px',
              marginBottom: '16px'
            }}>
              <p style={{ color: '#c4a882', fontSize: '11px', margin: '0 0 4px 0' }}>{entry.date}</p>
              <p style={{ color: '#c47a8a', fontSize: '13px', fontStyle: 'italic', margin: '0 0 6px 0' }}>"{entry.prompt}"</p>
              <p style={{ color: '#7a5060', fontSize: '14px', lineHeight: '1.6', margin: 0 }}>{entry.response}</p>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}

export default JournalPage
