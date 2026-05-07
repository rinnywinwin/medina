import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore"
import { db, auth } from "./firebase"

const MEDALS = ['🥇', '🥈', '🥉']

function LeaderboardPage() {
  const navigate = useNavigate()
  const [leaders, setLeaders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('stars', 'desc'), limit(10))
    getDocs(q).then(snap => {
      setLeaders(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const currentUid = auth.currentUser?.uid

  return (
    <div style={{ minHeight: '100vh', background: '#f5ede8', fontFamily: 'Georgia, serif' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '24px' }}>

        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <div onClick={() => navigate('/')} style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '20px' }}>🕌</span>
            <span style={{ background: 'linear-gradient(135deg, #e8878a, #7dba7d)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: '18px', fontWeight: '800', letterSpacing: '2px' }}>Medina</span>
          </div>
          <h1 style={{ background: 'linear-gradient(135deg, #e8878a, #e8c87a)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: '22px', fontWeight: '800', margin: '0 0 2px 0' }}>
            🏆 Leaderboard
          </h1>
          <p style={{ color: '#c4a882', fontSize: '11px', margin: 0 }}>Top mosque check-ins</p>
        </div>

        {loading && <p style={{ color: '#c4a882', fontSize: '13px' }}>Loading leaderboard...</p>}

        {!loading && leaders.length === 0 && (
          <div style={{ background: '#fffdf9', borderRadius: '20px', padding: '32px', textAlign: 'center', boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}>
            <p style={{ fontSize: '32px', margin: '0 0 8px 0' }}>🕌</p>
            <p style={{ color: '#c4a882', fontSize: '14px', margin: 0 }}>No check-ins yet. Be the first!</p>
          </div>
        )}

        {leaders.map((user, index) => {
          const isMe = user.id === currentUid
          const displayName = user.email?.split('@')[0] || 'Anonymous'
          const medal = MEDALS[index] ?? `#${index + 1}`

          return (
            <div key={user.id} style={{
              display: 'flex', alignItems: 'center', gap: '14px',
              background: isMe ? '#fffbf0' : '#fffdf9',
              border: `1.5px solid ${isMe ? '#e8c87a' : '#e8ddd5'}`,
              borderRadius: '16px',
              padding: '16px',
              marginBottom: '10px',
              boxShadow: isMe ? '0 4px 16px rgba(232,200,122,0.2)' : '0 2px 8px rgba(0,0,0,0.04)'
            }}>
              <span style={{ fontSize: index < 3 ? '26px' : '16px', fontWeight: '700', color: '#c4a882', minWidth: '32px', textAlign: 'center' }}>
                {medal}
              </span>
              <div style={{ flex: 1 }}>
                <p style={{ color: '#7a6060', fontSize: '15px', fontWeight: '700', margin: '0 0 2px 0' }}>
                  {displayName} {isMe && <span style={{ color: '#c4a882', fontSize: '12px', fontWeight: '400' }}>(you)</span>}
                </p>
                <p style={{ color: '#c4a882', fontSize: '12px', margin: 0 }}>
                  {user.stars ?? 0} mosque check-in{(user.stars ?? 0) !== 1 ? 's' : ''}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '20px', margin: 0 }}>⭐</p>
                <p style={{ color: '#d4a855', fontSize: '16px', fontWeight: '800', margin: '2px 0 0 0' }}>{user.stars ?? 0}</p>
              </div>
            </div>
          )
        })}

      </div>
    </div>
  )
}

export default LeaderboardPage
