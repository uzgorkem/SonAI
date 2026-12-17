// Takvim, destek/hibe ve sigorta ekranlarının ortak parçaları.
import { useEffect, useState } from 'react'
import { Bell, BellOff, BellRing, CalendarDays, Check, CircleHelp, ClipboardList, ExternalLink, HandCoins, Landmark, ShieldCheck, Smartphone, Sprout, X } from 'lucide-react'
import { Button, cx, useToast } from '../../components/ui'
import { ACTIVITY, fmtDate, fmtNum } from '../../constants'
import { pushApi } from '../../api/services'
import { DEMO } from '../../api/client'
import { disableNotifications, downloadIcs, enableNotifications, notifyState, showLocal, whenText } from '../../lib/reminders'

/** Takvim satırı türleri: renk, simge, kısa ad. */
export const KIND = {
  Gorev: { label: 'İş', icon: Sprout, dot: 'bg-forest-700', soft: 'bg-forest-50 text-forest-800' },
  Recete: { label: 'Reçete', icon: ClipboardList, dot: 'bg-amber-600', soft: 'bg-amber-50 text-amber-800' },
  Destek: { label: 'Destek', icon: Landmark, dot: 'bg-sky-700', soft: 'bg-sky-50 text-sky-800' },
  Hibe: { label: 'Hibe', icon: HandCoins, dot: 'bg-violet-700', soft: 'bg-violet-50 text-violet-800' },
  Sigorta: { label: 'Sigorta', icon: ShieldCheck, dot: 'bg-rose-700', soft: 'bg-rose-50 text-rose-800' },
  Police: { label: 'Poliçe', icon: ShieldCheck, dot: 'bg-rose-700', soft: 'bg-rose-50 text-rose-800' },
}
export const kindOf = (e) => (e.kind === 'Gorev' && e.taskType ? { ...KIND.Gorev, label: ACTIVITY[e.taskType]?.label ?? 'İş', color: ACTIVITY[e.taskType]?.color } : KIND[e.kind] ?? KIND.Gorev)

/** Takvim için hatırlatıcı türleri (form düğme sırası). */
export const TASK_TYPES = ['Ekim', 'Gubreleme', 'Ilaclama', 'Sulama', 'ToprakIsleme', 'Capalama', 'Budama', 'Hasat', 'Diger']
export const REMIND_OPTIONS = [
  { value: 0, label: 'Sadece o gün' }, { value: 1, label: '1 gün önce' }, { value: 3, label: '3 gün önce' }, { value: 7, label: '1 hafta önce' },
]

export const PHASE = {
  Acik: (p) => ({ label: p.daysLeft != null ? (p.daysLeft === 0 ? 'Başvuru bugün bitiyor' : `Başvuru açık · ${p.daysLeft} gün kaldı`) : 'Başvuru açık', cls: p.daysLeft != null && p.daysLeft <= 7 ? 'bg-red-700 text-white' : 'bg-forest-800 text-white' }),
  Yakinda: (p) => ({ label: `${fmtDate(p.applyStart)} tarihinde açılıyor`, cls: 'bg-sky-100 text-sky-900' }),
  Belirsiz: () => ({ label: 'Tarih henüz açıklanmadı', cls: 'bg-zinc-100 text-zinc-700' }),
  Kapandi: () => ({ label: 'Başvuru kapandı', cls: 'bg-zinc-100 text-zinc-500' }),
}
export const ELIG = {
  Uygun: { label: 'Uygun görünüyorsunuz', cls: 'bg-forest-50 text-forest-800 ring-forest-200', icon: Check },
  BilgiEksik: { label: 'Bilgi eksik', cls: 'bg-amber-50 text-amber-900 ring-amber-200', icon: CircleHelp },
  UygunDegil: { label: 'Uygun görünmüyor', cls: 'bg-zinc-100 text-zinc-600 ring-zinc-200', icon: X },
}

/** Telefon bildirimi aç/kapat kartı. */
export function NotifyCard({ compact = false }) {
  const toast = useToast()
  const [state, setState] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { notifyState().then(setState) }, [])
  if (!state || state === 'unsupported') return null
  const run = async (fn) => {
    setBusy(true)
    try { const s = await fn(); setState(s); return s } catch (e) { toast(e.message || 'Bildirim açılamadı.', 'error') } finally { setBusy(false) }
  }
  const test = async () => {
    if (state === 'on') { try { const r = await pushApi.test(); toast(r.message) } catch (e) { toast(e.message, 'error') } }
    else if (await showLocal('SonAI', 'Bildirimler çalışıyor. Ekim, gübre, ilaç ve son başvuru günlerini hatırlatacağız.', '/takvim', 'sonai-test')) toast('Deneme bildirimi gösterildi.')
  }
  if (state === 'on' || state === 'local') {
    if (compact) return null
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-forest-50 p-4 ring-1 ring-forest-100">
        <BellRing className="size-6 shrink-0 text-forest-800" />
        <p className="min-w-0 flex-1 text-sm text-forest-950">
          <span className="block font-semibold">Telefon bildirimleri açık</span>
          {state === 'on' ? 'Uygulama kapalıyken de hatırlatırız.' : DEMO ? 'Önizlemede bildirimler uygulama açıkken gösterilir.' : 'Bu tarayıcıda bildirim uygulama açıkken gösterilir.'}
        </p>
        <Button size="sm" variant="outline" onClick={test}>Dene</Button>
        {state === 'on' && <Button size="sm" variant="ghost" loading={busy} onClick={() => run(disableNotifications)}><BellOff className="size-4" />Kapat</Button>}
      </div>
    )
  }
  return (
    <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
      <div className="flex items-start gap-3">
        <Bell className="mt-0.5 size-6 shrink-0 text-amber-800" />
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold">Hatırlatmalar telefonunuza gelsin</p>
          {state === 'ios-install' ? (
            <p className="mt-1 text-sm text-zinc-700">iPhone'da bildirim için önce uygulamayı ana ekrana ekleyin: Safari'de <b>Paylaş</b> düğmesine, sonra <b>Ana Ekrana Ekle</b>'ye dokunun. Ana ekrandaki SonAI'yi açıp buraya dönün.</p>
          ) : state === 'denied' ? (
            <p className="mt-1 text-sm text-zinc-700">Bildirimler bu tarayıcıda engellenmiş. Tarayıcı ayarlarından bu site için bildirime izin verin, sonra sayfayı yenileyin.</p>
          ) : (
            <p className="mt-1 text-sm text-zinc-700">Ekim, gübreleme, ilaçlama, reçete son günü, destek başvurusu ve sigorta bitişini gününde hatırlatalım.</p>
          )}
          {state === 'off' && <Button className="mt-3 w-full sm:w-auto" loading={busy} onClick={() => run(enableNotifications).then((s) => s === 'on' || s === 'local' ? toast('Bildirimler açıldı.') : null)}><Smartphone className="size-4" />Bildirimleri aç</Button>}
        </div>
      </div>
    </div>
  )
}

/** "Telefon takvimime ekle" düğmesi (.ics). */
export const IcsButton = ({ events, name, label = 'Telefon takvimime ekle', className }) => (
  <Button size="sm" variant="outline" className={className} onClick={() => downloadIcs(events, name)} disabled={!events.length}><CalendarDays className="size-4" />{label}</Button>
)

/** Destek/hibe/sigorta programı kartı: dönem, uygunluk, şartlar, nasıl başvurulur. */
export function ProgramCard({ p, open: initial = false }) {
  const [open, setOpen] = useState(initial)
  const phase = PHASE[p.phase]?.(p) ?? PHASE.Belirsiz()
  const el = p.eligibility && ELIG[p.eligibility.status]
  const ev = [p.applyEnd && { key: `s${p.id}`, date: p.applyEnd, title: `Son başvuru günü: ${p.title}`, text: p.summary, remindOffsets: [7, 1] },
    p.applyStart && p.phase === 'Yakinda' && { key: `s${p.id}a`, date: p.applyStart, title: `Başvuru açılıyor: ${p.title}`, text: p.summary, remindOffsets: [0] }].filter(Boolean)
  return (
    <article className={cx('rounded-2xl bg-white p-4 ring-1', p.eligibility?.status === 'UygunDegil' ? 'ring-zinc-200' : 'ring-zinc-300')}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={cx('rounded-md px-2 py-0.5 text-xs font-semibold', KIND[p.kind]?.soft)}>{KIND[p.kind]?.label}</span>
        <span className={cx('rounded-md px-2 py-0.5 text-xs font-semibold', phase.cls)}>{phase.label}</span>
        {!p.isActive && <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs font-semibold text-white">Yayında değil</span>}
      </div>
      <h3 className="mt-2 text-base font-semibold leading-snug">{p.title}</h3>
      <p className="text-sm text-zinc-500">{p.institution}</p>
      {p.amount && <p className="mt-1 text-sm font-medium text-zinc-800">{p.amount}</p>}
      {p.applyEnd && <p className="mt-1 text-sm text-zinc-700">Son başvuru: <b>{fmtDate(p.applyEnd)}</b>{p.phase === 'Acik' && <span className="text-zinc-500"> ({whenText(p.applyEnd)})</span>}</p>}
      {el && (
        <button type="button" onClick={() => setOpen(!open)} className={cx('mt-3 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ring-1', el.cls)}>
          <el.icon className="size-4 shrink-0" /><span className="flex-1">{el.label}</span><span className="text-xs font-medium underline">{open ? 'Gizle' : 'Neden?'}</span>
        </button>
      )}
      {!el && !open && <button type="button" onClick={() => setOpen(true)} className="mt-2 text-sm font-medium text-forest-800 underline">Ayrıntılar</button>}
      {open && (
        <div className="mt-3 space-y-3 text-sm">
          {p.eligibility && (
            p.eligibility.checks.length ? (
              <ul className="space-y-1.5">
                {p.eligibility.checks.map((c) => (
                  <li key={c.label} className="flex gap-2">
                    <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-white', c.ok === true ? 'bg-forest-700' : c.ok === false ? 'bg-red-700' : 'bg-amber-500')}>
                      {c.ok === true ? <Check className="size-3" /> : c.ok === false ? <X className="size-3" /> : <CircleHelp className="size-3" />}
                    </span>
                    <span><b>{c.label}:</b> {c.detail}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-zinc-700">Özel bir şart yok; tüm çiftçiler başvurabilir.</p>
          )}
          {p.eligibility?.matchingFields?.length > 0 && p.crops.length > 0 && <p className="text-zinc-600">Kapsamdaki arazileriniz: {p.eligibility.matchingFields.join(', ')}</p>}
          {p.summary && <p className="text-zinc-700">{p.summary}</p>}
          {p.dateNote && <p className="rounded-lg bg-zinc-50 px-3 py-2 text-zinc-700">{p.dateNote}</p>}
          {(p.crops.length > 0 || p.provinces.length > 0 || p.minDecare || p.minAge || p.maxAge || p.requiresCks) && (
            <div className="text-zinc-600">
              <p className="font-semibold text-zinc-800">Şartlar</p>
              <ul className="ml-4 list-disc">
                {p.crops.length > 0 && <li>Ürünler: {p.crops.join(', ')}</li>}
                {p.provinces.length > 0 && <li>İller: {p.provinces.join(', ')}</li>}
                {p.minDecare && <li>En az {fmtNum(p.minDecare, 1)} dönüm</li>}
                {(p.minAge || p.maxAge) && <li>Yaş: {[p.minAge, p.maxAge].filter(Boolean).join('-')}{p.minAge && !p.maxAge ? ' ve üstü' : ''}</li>}
                {p.requiresCks && <li>Çiftçi Kayıt Sistemi (ÇKS) kaydı</li>}
              </ul>
            </div>
          )}
          {p.howToApply && (
            <div>
              <p className="font-semibold text-zinc-800">Nasıl başvurulur?</p>
              <ol className="ml-4 list-decimal text-zinc-700">{p.howToApply.split('\n').filter(Boolean).map((l) => <li key={l}>{l}</li>)}</ol>
            </div>
          )}
          {p.source && <p className="text-xs text-zinc-500">Kaynak: {p.source}</p>}
          <div className="flex flex-wrap gap-2">
            {p.url && <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm font-medium"><ExternalLink className="size-4" />Resmî sayfa</a>}
            {ev.length > 0 && p.phase !== 'Kapandi' && <IcsButton events={ev} name={`sonai-${p.id}`} />}
          </div>
        </div>
      )}
    </article>
  )
}
