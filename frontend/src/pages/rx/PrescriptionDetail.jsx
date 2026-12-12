import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BookmarkPlus, Check, ClipboardCheck, History, LocateFixed, MapPin, Wind, X } from 'lucide-react'
import { auditApi, prescriptionsApi } from '../../api/services'
import { fileUrl } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { PRODUCT_TYPE, RX_STATUS, fmtDate, fmtDateTime, fmtNum } from '../../constants'
import { Button, Card, ErrorBox, Input, PageTitle, SectionTitle, Sheet, Spinner, Textarea, useLoad, useToast } from '../../components/ui'
import { DemoDataNote, FlagDots, IssueList, StatusBadge } from '../../components/RxBits'
import PhotoInput from '../../components/PhotoInput'

const nowLocal = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16) }

/** Sahadan uygulama bildirimi: alan, miktarlar, zaman, GPS, fotoğraf, hava. */
function ApplicationForm({ p, onDone }) {
  const toast = useToast()
  const [a, setA] = useState({
    areaDecare: p.remainingAreaDecare, appliedAt: nowLocal(), photoUrl: null, note: '', latitude: null, longitude: null, windKmh: '', tempC: '', rainMm: '',
    items: Object.fromEntries(p.items.map((i) => [i.productId, +(i.dosePerDecare * p.remainingAreaDecare).toFixed(2)])),
  })
  const [gps, setGps] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value })
  const onArea = (e) => {
    const area = e.target.value
    setA({ ...a, areaDecare: area, items: Object.fromEntries(p.items.map((i) => [i.productId, +(i.dosePerDecare * (+area || 0)).toFixed(2)])) })
  }
  const locate = () => {
    if (!navigator.geolocation) { setGps('Bu cihaz konum vermiyor.'); return }
    setGps('Konum alınıyor…')
    navigator.geolocation.getCurrentPosition(
      (pos) => { setA((x) => ({ ...x, latitude: +pos.coords.latitude.toFixed(6), longitude: +pos.coords.longitude.toFixed(6) })); setGps(`±${Math.round(pos.coords.accuracy)} m`) },
      () => setGps('Konum izni verilmedi.'), { enableHighAccuracy: true, timeout: 10000 })
  }
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    const num = (v) => (v === '' || v == null ? null : +v)
    try {
      const r = await prescriptionsApi.addApplication(p.id, {
        areaDecare: +a.areaDecare, appliedAt: new Date(a.appliedAt).toISOString(), latitude: a.latitude, longitude: a.longitude, photoUrl: a.photoUrl, note: a.note,
        windKmh: num(a.windKmh), tempC: num(a.tempC), rainMm: num(a.rainMm), items: Object.entries(a.items).map(([productId, quantity]) => ({ productId: +productId, quantity: +quantity })),
      })
      toast(r.message, r.data.application.flags.some((f) => f.level === 'Hata') ? 'error' : 'ok'); onDone(r.data)
    } catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  return (
    <form className="space-y-3" onSubmit={submit}>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Uygulanan alan" hint={`(kalan ${fmtNum(p.remainingAreaDecare, 1)} da)`} type="number" step="0.1" min="0" max={p.remainingAreaDecare} value={a.areaDecare} onChange={onArea} required />
        <Input label="Zaman" type="datetime-local" value={a.appliedAt} max={nowLocal()} onChange={set('appliedAt')} required />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium text-zinc-700">Kullanılan miktar</p>
        {p.items.map((i) => {
          const dose = (+a.items[i.productId] || 0) / (+a.areaDecare || 1)
          const dev = i.dosePerDecare ? ((dose - i.dosePerDecare) / i.dosePerDecare) * 100 : 0
          return (
            <div key={i.productId} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm">{i.productName}</span>
              <input type="number" step="0.01" min="0" value={a.items[i.productId]} onChange={(e) => setA({ ...a, items: { ...a.items, [i.productId]: e.target.value } })}
                className="h-11 w-28 rounded-lg border border-zinc-300 px-2 text-right focus:border-forest-700 focus:outline-none" aria-label={`${i.productName} miktarı`} />
              <span className="w-10 text-sm text-zinc-500">{i.unit}</span>
              <span className={`w-14 text-right text-xs ${Math.abs(dev) > 25 ? 'text-red-700' : Math.abs(dev) > 10 ? 'text-amber-700' : 'text-zinc-500'}`}>{dev >= 0 ? '+' : ''}{fmtNum(dev, 0)}%</span>
            </div>
          )
        })}
      </div>
      <div className="rounded-lg border border-zinc-200 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm"><MapPin className="mr-1 inline size-4 text-zinc-500" />{a.latitude ? `${a.latitude}, ${a.longitude}` : 'Konum yok'}{gps && <span className="ml-2 text-xs text-zinc-500">{gps}</span>}</p>
          <Button type="button" size="sm" variant="outline" onClick={locate}><LocateFixed className="size-4" />Konumumu al</Button>
        </div>
      </div>
      <details className="rounded-lg border border-zinc-200 p-3 text-sm">
        <summary className="cursor-pointer font-medium text-zinc-700"><Wind className="mr-1 inline size-4" />Hava (boş bırakılırsa otomatik alınır)</summary>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Input label="Rüzgar km/sa" type="number" step="0.1" value={a.windKmh} onChange={set('windKmh')} />
          <Input label="Sıcaklık °C" type="number" step="0.1" value={a.tempC} onChange={set('tempC')} />
          <Input label="Yağış mm" type="number" step="0.1" value={a.rainMm} onChange={set('rainMm')} />
        </div>
      </details>
      <PhotoInput value={a.photoUrl} onChange={(photoUrl) => setA({ ...a, photoUrl })} label="Uygulama fotoğrafı" />
      <Textarea label="Not" value={a.note} onChange={set('note')} />
      <Button className="w-full" size="lg" loading={busy}><ClipboardCheck className="size-5" />Uygulamayı bildir</Button>
    </form>
  )
}

function Audit({ id }) {
  const log = useLoad(() => auditApi.list({ entity: 'Prescription', entityId: id }), [id])
  if (log.loading) return <Spinner />
  return (
    <ol className="space-y-2 border-l border-zinc-200 pl-4">
      {log.data?.map((l) => {
        let ch = {}; try { ch = JSON.parse(l.changes) } catch { /* yok */ }
        const status = ch.Status?.yeni ?? (typeof ch.Status === 'string' ? ch.Status : null)
        return (
          <li key={l.id} className="text-sm">
            <span className="font-medium">{l.action}</span>{status && <> · {RX_STATUS[status]?.label ?? status}</>}
            <span className="block text-xs text-zinc-500">{fmtDateTime(l.createdAt)} · {l.userName}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default function PrescriptionDetail() {
  const { id } = useParams()
  const { isEngineer, user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const rx = useLoad(() => prescriptionsApi.get(id), [id])
  const [applying, setApplying] = useState(false)
  const [busy, setBusy] = useState(null)
  const [auditKey, setAuditKey] = useState(0)

  if (rx.loading && !rx.data) return <Spinner />
  if (rx.error) return <ErrorBox error={rx.error} />
  const p = rx.data
  const canApply = ['Onaylandi', 'KismenUygulandi'].includes(p.status) && (isEngineer || p.farmerId === user.id)
  const act = async (name, fn) => {
    setBusy(name)
    try { const r = await fn(); toast(r.message); if (name === 'delete') navigate('/receteler'); else { rx.reload(); setAuditKey((k) => k + 1) } }
    catch (e) { toast(e.message, 'error') } finally { setBusy(null) }
  }
  const saveTemplate = () => {
    const name = `${p.crop} ${p.target ?? 'gübreleme'} – #${p.id}`
    act('tpl', () => prescriptionsApi.saveAsTemplate(p.id, name))
  }

  return (
    <div className="space-y-4">
      <Link to="/receteler" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> Reçeteler</Link>
      <PageTitle title={`Reçete #${p.id}`} sub={`${p.target || 'Gübreleme / ekim'} · ${p.crop}`} action={<StatusBadge status={p.status} />} />

      {p.safeHarvestDate && p.safeHarvestDate > new Date().toISOString().slice(0, 10) && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">Hasat bekleme süresi: <b>{fmtDate(p.safeHarvestDate)}</b> tarihinden önce hasat yapılamaz.</div>
      )}
      {p.issues?.length > 0 && <IssueList issues={p.issues} />}

      <Card className="p-0">
        <dl className="grid grid-cols-2 sm:grid-cols-4">
          {[['Parsel', <Link key="f" className="text-forest-800" to={`/arazi/${p.fieldId}`}>{p.fieldName}</Link>], ['Çiftçi', p.farmerName], ['Alan', `${fmtNum(p.appliedAreaDecare, 1)} / ${fmtNum(p.areaDecare, 1)} da`], ['Geçerlilik', `${fmtDate(p.validFrom)} – ${fmtDate(p.validUntil)}`]].map(([k, v]) => (
            <div key={k} className="px-4 py-3"><dt className="text-xs text-zinc-500">{k}</dt><dd className="text-sm font-medium">{v}</dd></div>
          ))}
        </dl>
        <p className="border-t border-zinc-200 px-4 py-2 text-xs text-zinc-500">Yazan: {p.createdByName}{p.approvedByName && ` · Onaylayan: ${p.approvedByName}, ${fmtDateTime(p.approvedAt)}`}</p>
      </Card>

      <SectionTitle>Ürünler</SectionTitle>
      <Card className="divide-y divide-zinc-100 p-0">
        {p.items.map((i) => (
          <div key={i.id} className="px-4 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-medium">{i.productName}</span>
              <span className="text-sm">{fmtNum(i.dosePerDecare, 2)} {i.unit}/da</span>
            </div>
            <p className="text-xs text-zinc-500">{PRODUCT_TYPE[i.productType]}{i.activeIngredient && ` · ${i.activeIngredient}`}{i.modeOfActionGroup && ` · ${i.modeOfActionGroup}`}{i.phiDays ? ` · PHI ${i.phiDays} gün` : ''}</p>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
              {[['Reçete', i.totalQuantity], ['Uygulanan', i.appliedQuantity], ['Kalan', i.remainingQuantity]].map(([k, v]) => (
                <div key={k} className="rounded-md bg-zinc-50 px-2 py-1.5"><dt className="text-xs text-zinc-500">{k}</dt><dd className="font-medium tabular-nums">{fmtNum(v, 1)} {i.unit}</dd></div>
              ))}
            </dl>
          </div>
        ))}
      </Card>
      {p.note && <p className="rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700">{p.note}</p>}

      <div className="flex flex-wrap gap-2">
        {canApply && <Button onClick={() => setApplying(true)}><ClipboardCheck className="size-5" />Uygulama bildir</Button>}
        {isEngineer && p.status === 'Taslak' && <Button loading={busy === 'approve'} onClick={() => act('approve', () => prescriptionsApi.approve(p.id))}><Check className="size-5" />Onayla</Button>}
        {isEngineer && p.status === 'Taslak' && <Button variant="outline" loading={busy === 'delete'} onClick={() => act('delete', () => prescriptionsApi.remove(p.id))}>Taslağı sil</Button>}
        {isEngineer && !['Taslak', 'Tamamlandi', 'IptalEdildi'].includes(p.status) && <Button variant="outline" loading={busy === 'cancel'} onClick={() => act('cancel', () => prescriptionsApi.cancel(p.id))}><X className="size-4" />İptal et</Button>}
        {isEngineer && <Button variant="ghost" loading={busy === 'tpl'} onClick={saveTemplate}><BookmarkPlus className="size-4" />Şablon olarak kaydet</Button>}
      </div>

      <SectionTitle>Uygulamalar ({p.applications.length})</SectionTitle>
      {p.applications.length === 0 ? <p className="text-sm text-zinc-500">Henüz sahadan uygulama bildirilmedi.</p> : p.applications.map((a) => (
        <Card key={a.id} className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">{fmtDateTime(a.appliedAt)} · {fmtNum(a.areaDecare, 1)} da</p>
            <FlagDots flags={a.flags} />
          </div>
          <p className="text-sm text-zinc-600">{a.appliedByName} · {a.items.map((i) => `${i.productName} ${fmtNum(i.dosePerDecare, 2)} ${i.unit}/da (%${i.deviationPercent > 0 ? '+' : ''}${fmtNum(i.deviationPercent, 1)})`).join(', ')}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
            <span>Konum: {a.latitude ? `${a.distanceToFieldM ?? '?'} m${a.gpsInsideField ? ' · parselde' : ' · parsel dışı'}` : 'yok'}</span>
            <span>Hava: {a.windKmh != null ? `${fmtNum(a.windKmh, 1)} km/sa, ${fmtNum(a.tempC, 1)} °C, ${fmtNum(a.rainMm, 1)} mm` : 'yok'}{a.weatherRisk && ' · riskli'}</span>
          </p>
          {a.photoUrl && <img src={fileUrl(a.photoUrl)} alt="Uygulama fotoğrafı" className="h-28 rounded-lg border border-zinc-200 object-cover" />}
          <IssueList issues={a.flags} compact />
          {a.note && <p className="text-sm text-zinc-600">{a.note}</p>}
        </Card>
      ))}

      {isEngineer && (
        <>
          <SectionTitle><History className="mr-1 inline size-4" />Değişiklik geçmişi</SectionTitle>
          <Audit key={auditKey} id={p.id} />
        </>
      )}
      <DemoDataNote />

      <Sheet open={applying} onClose={() => setApplying(false)} title="Uygulama bildir">
        <ApplicationForm p={p} onDone={() => { setApplying(false); rx.reload(); setAuditKey((k) => k + 1) }} />
      </Sheet>
    </div>
  )
}
