import { Fragment, useEffect } from 'react'
import { MapContainer, TileLayer, LayersControl, Marker, Polygon, Popup, Tooltip, CircleMarker, useMap, useMapEvents } from 'react-leaflet'
import { DEMO } from '../api/client'
import L from 'leaflet'
import { LocateFixed } from 'lucide-react'
import { ANKARA_CENTER } from '../constants'

// Önizlemede harita karoları yüklenemediği için ilçe merkezleri yön bulmak için gösterilir.
const PLACES = [['Ankara', 39.93, 32.86], ['Polatlı', 39.58, 32.15], ['Haymana', 39.43, 32.5], ['Beypazarı', 40.17, 31.92], ['Ayaş', 40.02, 32.35],
  ['Çubuk', 40.24, 33.03], ['Kalecik', 40.1, 33.41], ['Gölbaşı', 39.79, 32.8], ['Nallıhan', 40.19, 31.35], ['Sincan', 39.97, 32.58], ['Elmadağ', 39.92, 33.23]]
// eslint-disable-next-line react-refresh/only-export-components
export function DemoBase() {
  return PLACES.map(([n, la, lo]) => (
    <CircleMarker key={n} center={[la, lo]} radius={4} pathOptions={{ color: '#57534e', weight: 1, fillOpacity: 0.6 }} interactive={false}>
      <Tooltip permanent direction="right" offset={[6, 0]} className="!border-0 !bg-transparent !p-0 !text-[13px] !font-semibold !text-zinc-600 !shadow-none">{n}</Tooltip>
    </CircleMarker>
  ))
}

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
    else if (fields.length === 1 && fields[0].boundary?.length >= 3) map.fitBounds(fields[0].boundary, { padding: [30, 30], maxZoom: 16 })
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
      className="absolute right-3 top-3 z-[1000] flex h-10 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800">
      <LocateFixed className="size-5" /> Konumum
    </button>
  )
}

/**
 * Arazi haritası. fields: gösterilecek araziler, draft: yeni nokta, onPick: haritaya dokununca.
 */
export default function FieldMap({ fields = [], draft, onPick, renderPopup, height = '55vh', locate = true }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-zinc-200" style={{ height }}>
      {DEMO && <style>{`.leaflet-container{background:#eef0ec !important}.leaflet-tooltip:before{display:none}`}</style>}
      <MapContainer center={ANKARA_CENTER} zoom={8} className="h-full w-full" scrollWheelZoom>
        {DEMO ? <DemoBase /> : (
          <LayersControl position="bottomleft">
            <LayersControl.BaseLayer checked name="Harita">
              <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Uydu">
              <TileLayer attribution="Tiles &copy; Esri" maxZoom={19} url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
            </LayersControl.BaseLayer>
          </LayersControl>
        )}
        <FitBounds fields={fields} />
        {onPick && <ClickCatcher onClick={onPick} />}
        {fields.map((f) => (
          <Fragment key={f.id}>
            {f.boundary?.length >= 3 && (
              <Polygon positions={f.boundary} pathOptions={{ color: '#facc15', weight: 2, fillColor: '#155a33', fillOpacity: 0.3 }}>
                {renderPopup && <Popup>{renderPopup(f)}</Popup>}
              </Polygon>
            )}
            <Marker position={[f.latitude, f.longitude]} icon={pin('#155a33')}>
              {renderPopup && <Popup>{renderPopup(f)}</Popup>}
            </Marker>
          </Fragment>
        ))}
        {draft && <Marker position={[draft.lat, draft.lng]} icon={pin('#b91c1c', true)} />}
        {locate && !DEMO && <LocateButton onLocated={onPick} />}
      </MapContainer>
    </div>
  )
}
