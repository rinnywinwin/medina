import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet"
import L from "leaflet"
import markerIconPng from "leaflet/dist/images/marker-icon.png"
import markerShadowPng from "leaflet/dist/images/marker-shadow.png"
import { doc, setDoc, increment, addDoc, collection } from "firebase/firestore"
import { db, auth } from "./firebase"

const defaultIcon = new L.Icon({
  iconUrl: markerIconPng,
  shadowUrl: markerShadowPng,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lon2 - lon1) * Math.PI) / 180
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function MosquePage() {
  const navigate = useNavigate()
  const [userCoords, setUserCoords] = useState(null)
  const [mosques, setMosques] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [checkInInfo, setCheckInInfo] = useState(null)
  const [checkingIn, setCheckingIn] = useState(false)

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation not supported.")
      setLoading(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords
        setUserCoords({ latitude, longitude })

        try {
          const query = `[out:json][timeout:25];(node["amenity"="place_of_worship"]["religion"="muslim"](around:5000,${latitude},${longitude});way["amenity"="place_of_worship"]["religion"="muslim"](around:5000,${latitude},${longitude}););out center;`
          const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`)
          const data = await res.json()

          const result = data.elements
            .map(el => {
              const lat = el.lat ?? el.center?.lat
              const lon = el.lon ?? el.center?.lon
              const name = el.tags?.name || el.tags?.['name:en'] || 'Unnamed Mosque'
              if (!lat || !lon) return null
              return {
                id: el.id,
                name,
                lat,
                lon,
                distance: Math.round(getDistance(latitude, longitude, lat, lon))
              }
            })
            .filter(Boolean)
            .sort((a, b) => a.distance - b.distance)
            .slice(0, 10)

          setMosques(result)
          setLoading(false)
        } catch (err) {
          setError("Failed to load nearby mosques.")
          setLoading(false)
        }
      },
      () => {
        setError("Location access denied.")
        setLoading(false)
      }
    )
  }, [])

  const handleCheckIn = async (mosque) => {
    const user = auth.currentUser
    if (!user || checkingIn) return

    setCheckingIn(true)
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    try {
      // Award 1 star and store user info
      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        stars: increment(1)
      }, { merge: true })

      // Record the check-in
      await addDoc(collection(db, 'checkIns'), {
        uid: user.uid,
        mosqueName: mosque.name,
        timestamp: new Date()
      })

      setCheckInInfo({ mosqueName: mosque.name, time })
    } catch (err) {
      console.error("Check-in failed:", err)
    }

    setCheckingIn(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f5ede8', fontFamily: 'Georgia, serif' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '24px' }}>

        {/* Header */}
        <div style={{ marginBottom: '20px' }}>
          <div onClick={() => navigate('/')} style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '20px' }}>🕌</span>
            <span style={{ background: 'linear-gradient(135deg, #e8878a, #7dba7d)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: '18px', fontWeight: '800', letterSpacing: '2px' }}>Medina</span>
          </div>
          <h1 style={{ background: 'linear-gradient(135deg, #7aabba, #7dba7d)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: '22px', fontWeight: '800', margin: '0 0 2px 0' }}>
            Nearby Mosques
          </h1>
          <p style={{ color: '#c4a882', fontSize: '11px', margin: 0 }}>Within 5km · Check in to earn ⭐</p>
        </div>

        {loading && <p style={{ color: '#c4a882', fontSize: '13px' }}>📍 Finding mosques near you...</p>}
        {error && <p style={{ color: '#e07878', fontSize: '13px' }}>⚠️ {error}</p>}

        {/* Map */}
        {userCoords && (
          <div style={{ borderRadius: '20px', overflow: 'hidden', marginBottom: '16px', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}>
            <MapContainer
              center={[userCoords.latitude, userCoords.longitude]}
              zoom={15}
              style={{ height: '300px', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={[userCoords.latitude, userCoords.longitude]} icon={defaultIcon}>
                <Popup>📍 You are here</Popup>
              </Marker>
              {mosques.map(mosque => (
                <Marker key={mosque.id} position={[mosque.lat, mosque.lon]} icon={defaultIcon}>
                  <Popup>
                    <strong>{mosque.name}</strong><br />
                    <span style={{ fontSize: '12px', color: '#888' }}>
                      {mosque.distance < 1000 ? `${mosque.distance}m away` : `${(mosque.distance / 1000).toFixed(1)}km away`}
                    </span>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        )}

        {/* Check-in confirmation banner */}
        {checkInInfo && (
          <div style={{ background: '#f0fff0', border: '1.5px solid #9dcf9d', borderRadius: '12px', padding: '12px 16px', marginBottom: '12px' }}>
            <p style={{ color: '#5a9a5a', fontSize: '13px', margin: 0 }}>
              ✅ Checked in at <strong>{checkInInfo.mosqueName}</strong> · {checkInInfo.time} · <strong>+1 ⭐</strong>
            </p>
          </div>
        )}

        {/* Mosque list */}
        {mosques.map(mosque => {
          const isCheckedIn = checkInInfo?.mosqueName === mosque.name
          const gmapsUrl = `https://www.google.com/maps?q=${mosque.lat},${mosque.lon}`
          const reviewsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mosque.name)}`

          return (
            <div key={mosque.id} style={{
              background: isCheckedIn ? '#f0fff0' : '#fffdf9',
              border: `1.5px solid ${isCheckedIn ? '#9dcf9d' : '#e8ddd5'}`,
              borderRadius: '16px',
              padding: '16px',
              marginBottom: '12px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
            }}>
              <div style={{ marginBottom: '12px' }}>
                <p style={{ color: '#7a6060', fontSize: '15px', fontWeight: '700', margin: '0 0 2px 0' }}>{mosque.name}</p>
                <p style={{ color: '#c4a882', fontSize: '12px', margin: 0 }}>
                  📍 {mosque.distance < 1000 ? `${mosque.distance}m away` : `${(mosque.distance / 1000).toFixed(1)}km away`}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <a
                  href={gmapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ padding: '7px 12px', background: '#e8f4f8', color: '#5a9ab5', borderRadius: '8px', fontSize: '12px', fontWeight: '600', textDecoration: 'none' }}
                >
                  🗺 Directions
                </a>
                <a
                  href={reviewsUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ padding: '7px 12px', background: '#fff5e8', color: '#b5885a', borderRadius: '8px', fontSize: '12px', fontWeight: '600', textDecoration: 'none' }}
                >
                  ⭐ Reviews
                </a>
                <button
                  onClick={() => handleCheckIn(mosque)}
                  disabled={checkingIn}
                  style={{
                    padding: '7px 12px',
                    background: isCheckedIn ? '#9dcf9d' : 'linear-gradient(135deg, #7aabba, #7dba7d)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: checkingIn ? 'not-allowed' : 'pointer',
                    fontSize: '12px',
                    fontWeight: '600',
                    opacity: checkingIn ? 0.7 : 1
                  }}
                >
                  {isCheckedIn ? '✅ Checked In' : 'Check In +⭐'}
                </button>
              </div>
            </div>
          )
        })}

        {!loading && mosques.length === 0 && (
          <p style={{ color: '#c4a882', fontSize: '13px', textAlign: 'center' }}>No mosques found within 5km.</p>
        )}

      </div>
    </div>
  )
}

export default MosquePage
