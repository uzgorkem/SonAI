import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { CROPS, IRRIGATION, today } from '../constants'
import { Button, Input, Select, Textarea } from './ui'

/** Modül 1: Arazi kayıt formu. */
export default function FieldForm({ point, initial, onSubmit, saving }) {
  const [f, setF] = useState(() => initial ?? {
    name: '', village: '', crop: 'Buğday', plantingDate: today(), areaDecare: '', irrigationType: 'Kuru', note: '',
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    onSubmit({ ...f, areaDecare: Number(f.areaDecare), plantingDate: f.plantingDate || null, latitude: point.lat, longitude: point.lng })
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="flex items-center gap-1 text-sm font-semibold text-stone-700"><MapPin className="size-4" />{point.lat.toFixed(5)}, {point.lng.toFixed(5)}</p>
      <Input label="Arazi adı" required value={f.name} onChange={set('name')} placeholder="Örn. Dere kenarı tarla" />
      <Input label="Köy / Mevkii" value={f.village ?? ''} onChange={set('village')} placeholder="Örn. Yassıhüyük" />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Ekili ürün" value={f.crop} onChange={set('crop')}>{CROPS.map((c) => <option key={c}>{c}</option>)}</Select>
        <Input label="Alan" hint="(dekar)" type="number" inputMode="decimal" step="0.1" min="0.1" required value={f.areaDecare} onChange={set('areaDecare')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Ekim / dikim tarihi" type="date" value={f.plantingDate ?? ''} onChange={set('plantingDate')} />
        <Select label="Sulama" value={f.irrigationType} onChange={set('irrigationType')}>
          {Object.entries(IRRIGATION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </div>
      <Textarea label="Not" value={f.note ?? ''} onChange={set('note')} />
      <Button className="w-full" size="lg" loading={saving}>Araziyi kaydet</Button>
    </form>
  )
}
