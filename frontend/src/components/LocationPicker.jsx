import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { geoApi } from '../api/services'
import { Select } from './ui'

const norm = (s) => (s ?? '').toLocaleLowerCase('tr').trim()

/**
 * İl → ilçe → mahalle/köy seçimi. Her seçimde konum bulunur ve onLocate({lat,lng,zoom}) ile haritaya iletilir.
 * value: { city (il adı), district, village }. Kayıtlı il adı/ilçe varsa seçili gelir.
 */
export default function LocationPicker({ value, onChange, onLocate, defaultCity, defaultDistrict }) {
  const [cities, setCities] = useState([])
  const [districts, setDistricts] = useState([])
  const [hoods, setHoods] = useState([])
  const [code, setCode] = useState('')
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const first = useRef(true)

  const locate = async (c, d, n) => {
    if (!c) return
    setBusy(true)
    try {
      const p = await geoApi.locate(c, d, n)
      onLocate?.({ lat: p.latitude, lng: p.longitude, zoom: p.zoom })
      setNote(p.exact ? null : n ? 'Mahallenin tam konumu bulunamadı; harita ilçe merkezine gitti, tarlanızı oradan bulun.' : 'Tam konum bulunamadı; harita il merkezine gitti.')
    } catch { setNote('Konum bulunamadı; haritayı elle kaydırın.') } finally { setBusy(false) }
  }

  // İller ve başlangıç seçimi (düzenlemede arazinin, yenide kullanıcının ili/ilçesi).
  useEffect(() => {
    geoApi.cities().then(async (cs) => {
      setCities(cs)
      const city = cs.find((c) => norm(c.name) === norm(value.city || defaultCity))
      if (!city) return
      setCode(city.code)
      const ds = await geoApi.districts(city.code); setDistricts(ds)
      const dist = ds.find((d) => norm(d) === norm(value.district || defaultDistrict))
      if (!value.city) onChange({ city: city.name, district: dist ?? null, village: value.village })
      if (dist) setHoods(await geoApi.neighbourhoods(city.code, dist))
    }).catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const pickCity = async (c) => {
    setCode(c); setDistricts([]); setHoods([]); first.current = false
    const name = cities.find((x) => x.code === c)?.name ?? null
    onChange({ city: name, district: null, village: null })
    if (!c) return
    locate(c)
    setDistricts(await geoApi.districts(c))
  }
  const pickDistrict = async (d) => {
    setHoods([])
    onChange({ ...value, district: d || null, village: null })
    locate(code, d || null)
    if (d) setHoods(await geoApi.neighbourhoods(code, d))
  }
  const pickHood = (n) => {
    onChange({ ...value, village: n || null })
    locate(code, value.district, n || null)
  }
  const villageListed = !value.village || hoods.includes(value.village)

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-3">
      <p className="flex items-center gap-1.5 text-sm font-medium"><MapPin className="size-4 text-forest-700" />Tarlanın yeri {busy && <span className="text-xs font-normal text-zinc-500">· harita yönleniyor…</span>}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      <div className="col-span-2 md:col-span-1"><Select label="İl" value={code} onChange={(e) => pickCity(e.target.value)}>
        <option value="">Seçin</option>
        {cities.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
      </Select></div>
        <Select label="İlçe" value={value.district ?? ''} onChange={(e) => pickDistrict(e.target.value)} disabled={!districts.length}>
          <option value="">Seçin</option>
          {districts.map((d) => <option key={d}>{d}</option>)}
        </Select>
        <Select label="Mahalle / köy" value={value.village ?? ''} onChange={(e) => pickHood(e.target.value)} disabled={!hoods.length}>
          <option value="">Seçin</option>
          {!villageListed && <option>{value.village}</option>}
          {hoods.map((n) => <option key={n}>{n}</option>)}
        </Select>
      </div>
      {note ? <p className="text-xs text-amber-700">{note}</p> : <p className="text-xs text-zinc-500">Seçtikçe harita o bölgeye gider; ardından tarlanızın köşelerine dokunun.</p>}
    </div>
  )
}
