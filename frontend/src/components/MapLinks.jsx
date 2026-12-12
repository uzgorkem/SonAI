import { MapPinned, Navigation } from 'lucide-react'
import { cx } from './ui'

// API anahtarı gerektirmeyen Google Maps bağlantıları (Maps URLs).
export const gmapsView = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
export const gmapsDirections = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`

/** Detaylı bakış için Google Maps'e yönlendirir; uygulama içi önizleme Leaflet'te kalır. */
export default function MapLinks({ lat, lng, compact, dark }) {
  const base = compact
    ? 'inline-flex items-center gap-1 font-bold underline'
    : cx('inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 px-3 font-semibold',
      dark ? 'border-white/70 text-white hover:bg-white/10' : 'border-forest-800 bg-white text-forest-800 hover:bg-forest-50')
  return (
    <div className={compact ? 'flex flex-wrap gap-x-3 gap-y-1' : 'flex gap-2'}>
      <a href={gmapsView(lat, lng)} target="_blank" rel="noopener noreferrer" className={base}><MapPinned className={compact ? 'size-4' : 'size-5'} />Google Maps'te aç</a>
      <a href={gmapsDirections(lat, lng)} target="_blank" rel="noopener noreferrer" className={base}><Navigation className={compact ? 'size-4' : 'size-5'} />Yol tarifi</a>
    </div>
  )
}
