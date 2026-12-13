import { useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, LayersControl, Marker, Polygon, Polyline, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { LocateFixed, Trash2, Undo2 } from 'lucide-react'
import { DEMO } from '../api/client'
import { ANKARA_CENTER, fmtNum } from '../constants'
import { areaM2, selfIntersects } from '../lib/geo'
import { DemoBase } from './FieldMap'

const vertexIcon = L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<div style="width:18px;height:18px;border-radius:9999px;background:#fff;border:3px solid #155a33;box-shadow:0 1px 3px rgba(0,0,0,.35)"></div>' })
const midIcon = L.divIcon({ className: '', iconSize: [14, 14], iconAnchor: [7, 7], html: '<div style="width:14px;height:14px;border-radius:9999px;background:rgba(255,255,255,.75);border:2px solid #155a33"></div>' })

function Clicks({ onAdd }) {
  useMapEvents({ click: (e) => onAdd([+e.latlng.lat.toFixed(7), +e.latlng.lng.toFixed(7)]) })
  return null
}

function Fit({ ring, center }) {
  const map = useMap()
  useEffect(() => {
    if (ring.length >= 2) map.fitBounds(ring, { padding: [40, 40], maxZoom: 17 })
    else if (center) map.setView(center, 15)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** İl/ilçe/mahalle seçilince harita oraya uçar. */
function Focus({ focus }) {
  const map = useMap()
  useEffect(() => { if (focus) map.flyTo([focus.lat, focus.lng], focus.zoom, { duration: 1.2 }) }, [focus, map])
  return null
}

function Locate() {
  const map = useMap()
  const go = () => navigator.geolocation?.getCurrentPosition((p) => map.setView([p.coords.latitude, p.coords.longitude], 17), () => {}, { enableHighAccuracy: true, timeout: 10000 })
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); go() }} className="absolute right-3 top-3 z-[1000] flex h-10 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800">
      <LocateFixed className="size-5" /> Konumum
    </button>
  )
}

/**
 * Arazi sınırı çizimi. Haritaya dokunarak köşe ekleyin, köşeleri sürükleyerek düzenleyin,
 * kenar ortasındaki noktaya dokunarak araya köşe ekleyin, köşeye çift dokunarak silin.
 */
export default function PolygonEditor({ value, onChange, height = '60vh', center, focus }) {
  const ring = value ?? []
  const m2 = areaM2(ring)
  const crossing = useMemo(() => selfIntersects(ring), [ring])
  const set = (i, p) => onChange(ring.map((x, k) => (k === i ? p : x)))
  const mids = ring.length >= 3 ? ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] }) : []

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl border border-zinc-200" style={{ height }}>
        {DEMO && <style>{`.leaflet-container{background:#eef0ec !important}.leaflet-tooltip:before{display:none}`}</style>}
        <MapContainer center={center ?? ANKARA_CENTER} zoom={center ? 15 : 8} className="h-full w-full" doubleClickZoom={false} scrollWheelZoom>
          {DEMO ? <DemoBase /> : (
            <LayersControl position="bottomleft">
              <LayersControl.BaseLayer checked name="Uydu">
                <TileLayer attribution="Tiles &copy; Esri" maxZoom={19} url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
              </LayersControl.BaseLayer>
              <LayersControl.BaseLayer name="Harita">
                <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              </LayersControl.BaseLayer>
            </LayersControl>
          )}
          <Fit ring={ring} center={center} />
          <Focus focus={focus} />
          <Clicks onAdd={(p) => onChange([...ring, p])} />
          {ring.length >= 3 ? <Polygon positions={ring} pathOptions={{ color: crossing ? '#b91c1c' : '#facc15', weight: 3, fillOpacity: 0.25 }} />
            : ring.length === 2 && <Polyline positions={ring} pathOptions={{ color: '#facc15', weight: 3 }} />}
          {mids.map((p, i) => (
            <Marker key={`m${i}-${p[0]}`} position={p} icon={midIcon} eventHandlers={{ click: (e) => { L.DomEvent.stopPropagation(e); const r = [...ring]; r.splice(i + 1, 0, p); onChange(r) } }} />
          ))}
          {ring.map((p, i) => (
            <Marker key={`v${i}`} position={p} icon={vertexIcon} draggable title={`Köşe ${i + 1}`}
              eventHandlers={{
                click: (e) => L.DomEvent.stopPropagation(e),
                drag: (e) => { const ll = e.target.getLatLng(); set(i, [+ll.lat.toFixed(7), +ll.lng.toFixed(7)]) },
                dblclick: (e) => { L.DomEvent.stopPropagation(e); onChange(ring.filter((_, k) => k !== i)) },
              }} />
          ))}
          {!DEMO && <Locate />}
        </MapContainer>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <p className="text-lg font-semibold tabular-nums">{fmtNum(m2 / 1000, 2)} dönüm <span className="text-sm font-normal text-zinc-500">({fmtNum(m2, 0)} m²)</span></p>
          <p className="text-xs text-zinc-500">{ring.length < 3 ? `Haritaya dokunarak köşe ekleyin (${ring.length}/3)` : `${ring.length} köşe · köşeleri sürükleyin, kenar ortasına dokunup köşe ekleyin, çift dokunup silin`}</p>
          {crossing && <p className="text-xs font-medium text-red-700">Kenarlar kesişiyor; köşeleri sınır sırasıyla düzenleyin.</p>}
        </div>
        <button type="button" disabled={!ring.length} onClick={() => onChange(ring.slice(0, -1))} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium disabled:opacity-40"><Undo2 className="size-4" />Geri al</button>
        <button type="button" disabled={!ring.length} onClick={() => onChange([])} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium disabled:opacity-40"><Trash2 className="size-4" />Temizle</button>
      </div>
    </div>
  )
}
