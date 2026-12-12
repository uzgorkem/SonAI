import { useState } from 'react'
import { Camera, X } from 'lucide-react'
import { uploadApi } from '../api/services'
import { fileUrl } from '../api/client'
import { Loader2 } from 'lucide-react'

/** Fotoğraf yükle veya kamerayla çek. Yüklenen dosyanın URL'ini onChange ile verir. */
export default function PhotoInput({ value, onChange, label = 'Fotoğraf ekle' }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const pick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true); setErr(null)
    try { onChange(await uploadApi.photo(file)) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  if (value) return (
    <div className="relative inline-block">
      <img src={fileUrl(value)} alt="Yüklenen fotoğraf" className="h-36 rounded-xl border border-zinc-300 object-cover" />
      <button type="button" onClick={() => onChange(null)} className="absolute -right-2 -top-2 rounded-full bg-red-700 p-1 text-white" aria-label="Fotoğrafı kaldır"><X className="size-5" /></button>
    </div>
  )
  return (
    <div>
      <label className="flex h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-100">
        {busy ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />}
        {busy ? 'Yükleniyor…' : label}
        <input type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
      </label>
      {err && <p className="mt-1 text-sm font-semibold text-red-800">{err}</p>}
    </div>
  )
}
