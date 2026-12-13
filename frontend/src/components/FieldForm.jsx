import { useState } from 'react'
import { CROPS, IRRIGATION, fmtNum, today } from '../constants'
import { areaM2, centroid, selfIntersects } from '../lib/geo'
import { Button, Input, Select, Textarea } from './ui'
import PolygonEditor from './PolygonEditor'
import LocationPicker from './LocationPicker'
import { useAuth } from '../context/AuthContext'

/** Arazi formu: sınır poligonu çizilir, alan otomatik hesaplanır. Yeni arazide ilk mahsul de girilir. */
export default function FieldForm({ initial, onSubmit, saving, center }) {
  const isNew = !initial?.id
  const [f, setF] = useState(() => ({
    name: '', village: '', crop: 'Buğday', plantingDate: today(), irrigationType: 'Kuru', note: '', ...initial,
  }))
  const [ring, setRing] = useState(initial?.boundary ?? [])
  const [err, setErr] = useState(null)
  const [focus, setFocus] = useState(null)
  const { user } = useAuth()
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const m2 = areaM2(ring)

  const submit = (e) => {
    e.preventDefault()
    if (ring.length < 3) { setErr('Arazi sınırını haritada en az 3 köşe ile çizin.'); return }
    if (selfIntersects(ring)) { setErr('Sınır kenarları kesişiyor. Köşeleri düzeltin.'); return }
    if (m2 < 10) { setErr('Çizilen alan çok küçük.'); return }
    setErr(null)
    const [lat, lng] = centroid(ring)
    onSubmit({
      name: f.name, village: f.village || null, city: f.city || null, district: f.district || null, irrigationType: f.irrigationType, note: f.note || null,
      crop: isNew ? (f.crop || '').trim() : null, plantingDate: isNew ? f.plantingDate || null : null,
      boundary: ring, areaDecare: +(m2 / 1000).toFixed(2), latitude: lat, longitude: lng,
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="lg:col-span-2">
          <LocationPicker value={{ city: f.city, district: f.district, village: f.village }} onChange={(v) => setF((o) => ({ ...o, ...v }))}
          onLocate={setFocus} defaultCity={user?.city || 'Ankara'} defaultDistrict={user?.district} />
      </div>
      <PolygonEditor value={ring} onChange={setRing} center={center} focus={focus} height="62vh" />
      <div className="space-y-3">
        <Input label="Arazi adı" required maxLength={120} value={f.name} onChange={set('name')} placeholder="Örn. Dere kenarı tarla" />
        <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
          <p className="text-xs text-zinc-500">Hesaplanan alan</p>
          <p className="font-semibold tabular-nums">{fmtNum(m2 / 1000, 2)} dönüm · {fmtNum(m2, 0)} m²</p>
        </div>
        {isNew && (
          <div className="space-y-3">
            <div>
              <Input label="Ekili ürün" required maxLength={60} list="field-crop-names" value={f.crop} onChange={set('crop')} placeholder="Listeden seçin ya da kendiniz yazın" />
              <datalist id="field-crop-names">{CROPS.map((c) => <option key={c} value={c} />)}</datalist>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CROPS.map((c) => (
                  <button key={c} type="button" onClick={() => setF((o) => ({ ...o, crop: c }))}
                    className={`rounded-full border px-3 py-1.5 text-sm ${f.crop === c ? 'border-forest-800 bg-forest-800 text-white' : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'}`}>{c}</button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-zinc-500">Ürününüz listede yoksa kutuya adını yazmanız yeterli.</p>
            </div>
            <Input label="Ekim tarihi" type="date" value={f.plantingDate ?? ''} onChange={set('plantingDate')} />
          </div>
        )}
        <Select label="Sulama" value={f.irrigationType} onChange={set('irrigationType')}>
          {Object.entries(IRRIGATION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Textarea label="Not" value={f.note ?? ''} onChange={set('note')} />
        {!isNew && <p className="text-xs text-zinc-500">Ekili ürün ve tarihleri “Mahsuller” bölümünden yönetilir.</p>}
        {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{err}</p>}
        <Button className="w-full" size="lg" loading={saving}>{isNew ? 'Araziyi kaydet' : 'Değişiklikleri kaydet'}</Button>
      </div>
    </form>
  )
}
