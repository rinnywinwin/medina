import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { auth, db } from "./firebase"
import { signOut } from "firebase/auth"
import { doc, onSnapshot } from "firebase/firestore"

function Dashboard({ user }) {
  const navigate = useNavigate()
  const [prayerTimes, setPrayerTimes] = useState(null)
  const [loading, setLoading] = useState(true)
  const [locationError, setLocationError] = useState(null)
  const [cityName, setCityName] = useState(null)
  const [checkedPrayers, setCheckedPrayers] = useState({
    Fajr: false, Dhuhr: false, Asr: false, Maghrib: false, Isha: false
  })
  const [stars, setStars] = useState(0)

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) setStars(snap.data().stars ?? 0)
    })
    return () => unsub()
  }, [user.uid])

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError("Your browser doesn't support location.")
      setLoading(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords

        try {
          const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`)
          const geoData = await geoRes.json()
          const city = geoData.address.city || geoData.address.town || geoData.address.county || "Your Location"
          setCityName(city)

          const prayerRes = await fetch(`https://api.aladhan.com/v1/timings?latitude=${latitude}&longitude=${longitude}&method=3`)
          const prayerData = await prayerRes.json()
          const t = prayerData.data.timings

          setPrayerTimes({
            Fajr: t.Fajr,
            Dhuhr: t.Dhuhr,
            Asr: t.Asr,
            Maghrib: t.Maghrib,
            Isha: t.Isha
          })
          setLoading(false)

        } catch (err) {
          setLocationError("Failed to fetch prayer times. Please try again.")
          setLoading(false)
        }
      },
      () => {
        setLocationError("Location access denied. Please allow location access.")
        setLoading(false)
      }
    )
  }, [])

  const togglePrayer = (prayer) => {
    setCheckedPrayers(prev => ({ ...prev, [prayer]: !prev[prayer] }))
  }

  const handleLogout = async () => {
    await signOut(auth)
  }

  const prayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
  const completedCount = Object.values(checkedPrayers).filter(Boolean).length

  return (
    <div style={{ minHeight: '100vh', background: '#f5ede8', fontFamily: 'Georgia, serif', padding: '24px' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <div>
            <h1 style={{ background: 'linear-gradient(135deg, #e8878a, #7dba7d)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: '28px', fontWeight: '800', margin: 0, letterSpacing: '2px' }}>
              🕌 Medina
            </h1>
            <p style={{ color: '#c4a882', fontSize: '12px', margin: '4px 0 0 0' }}>
              Assalamualaikum 🤍 {cityName && `— ${cityName}`}
            </p>
            <p style={{ color: '#b8a090', fontSize: '11px', margin: '2px 0 0 0' }}>
              {new Date().toLocaleDateString('en-MY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <button onClick={handleLogout} style={{ padding: '8px 16px', background: '#f0a0a0', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}>
            Logout
          </button>
        </div>

        {/* Points Card */}
        <div style={{ background: 'linear-gradient(135deg, #e8c87a, #e8a87a)', borderRadius: '20px', padding: '20px 24px', marginBottom: '16px', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', margin: '0 0 4px 0', letterSpacing: '1px', textTransform: 'uppercase' }}>Total Points</p>
            <p style={{ color: 'white', fontSize: '36px', fontWeight: '800', margin: '0 0 2px 0', lineHeight: 1 }}>⭐ {stars}</p>
            <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '11px', margin: '6px 0 0 0' }}>Earn points by checking in at mosques</p>
          </div>
          <button
            onClick={() => navigate('/leaderboard')}
            style={{ padding: '10px 18px', background: 'rgba(255,255,255,0.25)', color: 'white', border: '1.5px solid rgba(255,255,255,0.5)', borderRadius: '12px', cursor: 'pointer', fontSize: '13px', fontWeight: '700', whiteSpace: 'nowrap' }}
          >
            🏆 Leaderboard
          </button>
        </div>

        {/* Prayer Times Card */}
        <div style={{ background: '#fffdf9', borderRadius: '20px', padding: '24px', marginBottom: '16px', boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}>
          <h2 style={{ color: '#d4878a', fontSize: '16px', margin: '0 0 16px 0', letterSpacing: '1px' }}>
            🕐 Today's Prayer Times
          </h2>

          {loading && <p style={{ color: '#c4a882', fontSize: '13px' }}>📍 Detecting your location...</p>}
          {locationError && <p style={{ color: '#e07878', fontSize: '13px' }}>⚠️ {locationError}</p>}

          {!loading && !locationError && prayerTimes && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(60px, 1fr))', gap: '8px' }}>
              {prayers.map(prayer => (
                <div key={prayer} style={{ textAlign: 'center', background: '#fff5f5', borderRadius: '12px', padding: '12px 6px' }}>
                  <p style={{ color: '#d4878a', fontSize: '11px', margin: '0 0 4px 0', fontWeight: '700' }}>{prayer}</p>
                  <p style={{ color: '#7a6060', fontSize: '12px', margin: 0, fontWeight: '600' }}>{prayerTimes[prayer]}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prayer Log Card */}
        <div style={{ background: '#fffdf9', borderRadius: '20px', padding: '24px', marginBottom: '16px', boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}>
          <h2 style={{ color: '#7dba7d', fontSize: '16px', margin: '0 0 4px 0', letterSpacing: '1px' }}>✅ Today's Prayer Log</h2>
          <p style={{ color: '#c4a882', fontSize: '12px', margin: '0 0 16px 0' }}>Tap to mark as prayed 🤍</p>

          {prayers.map(prayer => (
            <div key={prayer} onClick={() => togglePrayer(prayer)} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '14px 16px', marginBottom: '8px', borderRadius: '12px',
              background: checkedPrayers[prayer] ? '#f0fff0' : '#fff8f8',
              border: `1.5px solid ${checkedPrayers[prayer] ? '#9dcf9d' : '#f5d5d5'}`,
              cursor: 'pointer'
            }}>
              <div>
                <span style={{ color: '#7a6060', fontSize: '15px', fontWeight: '600' }}>{prayer}</span>
                {prayerTimes && (
                  <span style={{ color: '#c4a882', fontSize: '12px', marginLeft: '10px' }}>{prayerTimes[prayer]}</span>
                )}
              </div>
              <span style={{ fontSize: '20px' }}>{checkedPrayers[prayer] ? '✅' : '⬜'}</span>
            </div>
          ))}

          {/* Progress */}
          <div style={{ marginTop: '16px', textAlign: 'center' }}>
            <p style={{ color: '#c4a882', fontSize: '13px' }}>{completedCount} / 5 prayers completed today</p>
            <div style={{ background: '#f5ede8', borderRadius: '10px', height: '8px', marginTop: '8px' }}>
              <div style={{
                background: 'linear-gradient(135deg, #e8878a, #7dba7d)',
                borderRadius: '10px', height: '8px',
                width: `${(completedCount / 5) * 100}%`,
                transition: 'width 0.3s'
              }} />
            </div>
          </div>
        </div>

        {/* Bottom Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <button
            onClick={() => navigate('/mosques')}
            style={{
              padding: '18px', background: 'linear-gradient(135deg, #7aabba, #7dba7d)',
              color: 'white', border: 'none', borderRadius: '20px',
              fontSize: '14px', fontWeight: '700', cursor: 'pointer',
              boxShadow: '0 4px 16px rgba(0,0,0,0.08)'
            }}
          >
            🕌 Find Mosques
          </button>
          <button
            onClick={() => navigate('/journal')}
            style={{
              padding: '18px', background: 'linear-gradient(135deg, #e8878a, #e8a0b0)',
              color: 'white', border: 'none', borderRadius: '20px',
              fontSize: '14px', fontWeight: '700', cursor: 'pointer',
              boxShadow: '0 4px 16px rgba(0,0,0,0.08)'
            }}
          >
            📓 Journal
          </button>
        </div>

      </div>
    </div>
  )
}

export default Dashboard
