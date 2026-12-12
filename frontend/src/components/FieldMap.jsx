import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { LocateFixed } from 'lucide-react'
import { ANKARA_CENTER, CROP_COLORS } from '../constants'

const pin = (color, big = false) => L.divIcon({
  className: '',
  iconSize: big ? [40, 52] : [32, 42],
  iconAnchor: big ? [20, 52] : [16, 42],
  popupAnchor: [0, -38],
  html: `<svg viewBox="0 0 32 42" width="${big ? 40 : 32}" height="${big ? 52 : 42}"><path d="M16 1C8 1 1.5 7.3 1.5 15.2 1.5 26 16 41 16 41s14.5-15 14.5-25.8C30.5 7.3 24 1 16 1z" fill="${color}" stroke="#fff" stroke-width="2.5"/><circle cx="16" cy="15" r="5.5" fill="#fff"/></svg>`,
})

function ClickCatcher({ onClick }) {
  useMapEvents({ click: (e) => onClick?.(e.latlng) })
  return null
}

function FitBounds({ fields }) {
  const map = useMap()
  useEffect(() => {
    if (fields.length > 1) map.fitBounds(fields.map((f) => [f.latitude, f.longitude]), { padding: [40, 40], maxZoom: 13 })
    else if (fields.length === 1) map.setView([fields[0].latitude, fields[0].longitude], 13)
  }, [fields.length]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

function LocateButton({ onLocated }) {
  const map = useMap()
  const go = () => navigator.geolocation?.getCurrentPosition(
    (p) => { const ll = [p.coords.latitude, p.coords.longitude]; map.setView(ll, 15); onLocated?.({ lat: ll[0], lng: ll[1] }) },
    () => alert('Konum alınamadı. Tarayıcı konum iznini kontrol edin.'),
    { enableHighAccuracy: true, timeout: 10000 })
  return (
    <button type="button" onClick={go}
      className="absolute right-3 top-3 z-[1000] flex min-h-12 items-center gap-2 rounded-xl border-2 border-forest-800 bg-white px-3 font-semibold text-forest-800 shadow">
      <LocateFixed className="size-5" /> Konumum
    </button>
  )
}

/**
 * Arazi haritası. fields: gösterilecek araziler, draft: yeni nokta, onPick: haritaya dokununca.
 */
export default function FieldMap({ fields = [], draft, onPick, renderPopup, height = '55vh', locate = true }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-stone-300" style={{ height }}>
      <MapContainer center={ANKARA_CENTER} zoom={8} className="h-full w-full" scrollWheelZoom>
        <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitBounds fields={fields} />
        {onPick && <ClickCatcher onClick={onPick} />}
        {fields.map((f) => (
          <Marker key={f.id} position={[f.latitude, f.longitude]} icon={pin(CROP_COLORS[f.crop] || '#1f4d2b')}>
            {renderPopup && <Popup>{renderPopup(f)}</Popup>}
          </Marker>
        ))}
        {draft && <Marker position={[draft.lat, draft.lng]} icon={pin('#e53e3e', true)} />}
        {locate && <LocateButton onLocated={onPick} />}
      </MapContainer>
    </div>
  )
}
