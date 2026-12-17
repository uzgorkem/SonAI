// Destek ve hibe takvimi (Tarım ve Orman Bakanlığı) ile tarım sigortası (TARSİM): başvuru tarihleri ve uygunluk ön kontrolü.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Landmark, Pencil, Plus, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react'
import { fieldsApi, insuranceApi, supportApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { fmtDate, fmtNum } from '../../constants'
import { Button, Empty, ErrorBox, Input, PageTitle, Select, Sheet, Spinner, Tabs, Textarea, cx, useLoad, useToast } from '../../components/ui'
import { isoDay, addDays } from '../../lib/reminders'
import { NotifyCard, ProgramCard } from './planBits'

/** Uygunluk için iki soru: ÇKS kaydı ve doğum yılı. Bilgiler destek modülünün kendi kaydında tutulur (kullanıcı kaydında değil). */
function FarmProfile(props) {
  const prof = useLoad(supportApi.profile)
  if (prof.loading && !prof.data) return null
  return <FarmProfileForm {...props} profile={prof.data ?? {}} onChanged={prof.reload} />
}

function FarmProfileForm({ programs, onSaved, profile, onChanged }) {
  const toast = useToast()
  const missing = profile.cksRegistered == null || profile.birthYear == null
  const [open, setOpen] = useState(missing)
  const [cks, setCks] = useState(profile.cksRegistered ?? null)
  const [year, setYear] = useState(profile.birthYear ?? '')
  const [busy, setBusy] = useState(false)
  const needsInfo = programs.filter((p) => p.eligibility?.status === 'BilgiEksik').length
  const save = async () => {
    setBusy(true)
    try { const r = await supportApi.setProfile({ cksRegistered: cks, birthYear: year ? +year : null }); toast(r.message); setOpen(false); onChanged(); onSaved() }
    catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  if (!open) {
    return (
      <p className="text-sm text-zinc-600">
        ÇKS kaydı: <b>{profile.cksRegistered == null ? 'belirtilmedi' : profile.cksRegistered ? 'var' : 'yok'}</b> · Doğum yılı: <b>{profile.birthYear ?? 'belirtilmedi'}</b>{' '}
        <button type="button" onClick={() => setOpen(true)} className="font-medium text-forest-800 underline">Değiştir</button>
      </p>
    )
  }
  const Opt = ({ v, label }) => (
    <button type="button" onClick={() => setCks(v)} className={cx('h-12 flex-1 rounded-xl text-base font-medium ring-1', cks === v ? 'bg-forest-800 text-white ring-forest-800' : 'bg-white ring-zinc-300')}>{label}</button>
  )
  return (
    <section className="rounded-2xl bg-sky-50 p-4 ring-1 ring-sky-100">
      <p className="text-base font-semibold">Size uygun olanları bulalım</p>
      <p className="mt-0.5 text-sm text-zinc-700">{needsInfo > 0 ? `${needsInfo} program için bilgi eksik. ` : ''}İki soruyu cevaplayın; arazileriniz ve ürünleriniz zaten biliniyor.</p>
      <p className="mb-1.5 mt-3 text-sm font-medium">Çiftçi Kayıt Sistemi (ÇKS) kaydınız var mı?</p>
      <div className="flex gap-2"><Opt v={true} label="Var" /><Opt v={false} label="Yok" /><Opt v={null} label="Bilmiyorum" /></div>
      <Input className="mt-3" label="Doğum yılınız" hint="(genç çiftçi destekleri için)" type="number" inputMode="numeric" min={1920} max={new Date().getFullYear() - 16} value={year} onChange={(e) => setYear(e.target.value)} placeholder="Örn. 1985" />
      <Button className="mt-3 w-full" loading={busy} onClick={save}>Kaydet ve kontrol et</Button>
    </section>
  )
}

function ProgramList({ kind, emptyText }) {
  const { isEngineer } = useAuth()
  const list = useLoad(() => supportApi.list(kind), [kind])
  const [showAll, setShowAll] = useState(false)
  if (list.loading && !list.data) return <Spinner />
  const all = (list.data ?? []).filter((p) => kind || p.kind !== 'Sigorta')
  const mine = all.filter((p) => p.eligibility?.status !== 'UygunDegil' && p.phase !== 'Kapandi')
  const other = all.filter((p) => !mine.includes(p))
  return (
    <div className="space-y-3">
      <ErrorBox error={list.error} />
      {kind !== 'Sigorta' && !isEngineer && <FarmProfile programs={all} onSaved={list.reload} />}
      {mine.length ? <div className="grid gap-3 md:grid-cols-2">{mine.map((p) => <ProgramCard key={p.id} p={p} />)}</div> : <Empty icon={Landmark} title={emptyText} />}
      {other.length > 0 && (
        <>
          <button type="button" onClick={() => setShowAll(!showAll)} className="h-10 text-sm font-medium text-zinc-600">{showAll ? 'Diğerlerini gizle' : `Uygun görünmeyen ya da kapanan ${other.length} program`}</button>
          {showAll && <div className="grid gap-3 md:grid-cols-2">{other.map((p) => <ProgramCard key={p.id} p={p} />)}</div>}
        </>
      )}
      <p className="text-xs text-zinc-500">Bu liste bilgilendirme amaçlıdır; kesin uygunluk ve tarihler için il/ilçe tarım müdürlüğüne ya da sigorta acentenize danışın.</p>
    </div>
  )
}

const POLICY_STATUS = {
  Aktif: { label: 'Aktif', cls: 'bg-forest-50 text-forest-800' },
  Bitiyor: { label: 'Bitiyor', cls: 'bg-red-700 text-white' },
  Bitti: { label: 'Süresi doldu', cls: 'bg-zinc-200 text-zinc-700' },
  Baslamadi: { label: 'Başlamadı', cls: 'bg-sky-100 text-sky-900' },
}
const emptyPolicy = (fieldId = '') => ({ id: null, fieldId, policyNo: '', company: '', crop: '', coverage: 'Dolu, fırtına, sel, yangın', startDate: isoDay(), endDate: addDays(isoDay(), 365), note: '' })

/** Tarım sigortası: poliçelerim, sigortasız araziler, TARSİM dönemleri. */
function Insurance() {
  const toast = useToast()
  const ov = useLoad(insuranceApi.overview)
  const fields = useLoad(fieldsApi.list)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      const dto = { ...form, fieldId: form.fieldId ? +form.fieldId : null }
      const r = form.id ? await insuranceApi.update(form.id, dto) : await insuranceApi.add(dto)
      toast(r.message); setForm(null); ov.reload()
    } catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  const remove = async () => {
    try { const r = await insuranceApi.remove(confirm.id); toast(r.message); setConfirm(null); ov.reload() } catch (x) { toast(x.message, 'error') }
  }
  const d = ov.data
  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-100">
        <p className="flex items-center gap-2 text-base font-semibold"><ShieldCheck className="size-5 text-rose-800" />Ürününüz sigortalı mı?</p>
        <p className="mt-1 text-sm text-zinc-700">Devlet tarım sigortası priminin <b>%50</b>'sini, don ve kuraklık teminatında <b>%70</b>'ini öder. Poliçenizi buraya girin, bitmeden 1 ay, 1 hafta ve 1 gün önce hatırlatalım.</p>
      </section>
      <ErrorBox error={ov.error} />
      {ov.loading && !d ? <Spinner /> : d && <>
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Poliçelerim</h2>
            <Button size="sm" onClick={() => setForm(emptyPolicy())}><Plus className="size-4" />Poliçe ekle</Button>
          </div>
          {d.policies.length === 0 ? <Empty icon={ShieldCheck} title="Henüz poliçe eklemediniz" /> : (
            <ul className="space-y-2">
              {d.policies.map((p) => {
                const st = POLICY_STATUS[p.status]
                return (
                  <li key={p.id} className="rounded-2xl bg-white p-4 ring-1 ring-zinc-200">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cx('rounded-md px-2 py-0.5 text-xs font-semibold', st.cls)}>{st.label}</span>
                      <p className="font-semibold">{p.fieldName ?? p.crop}</p>
                      {p.fieldName && p.crop && <span className="text-sm text-zinc-500">{p.crop}</span>}
                    </div>
                    <p className="mt-1 text-sm text-zinc-700">{fmtDate(p.startDate)} – <b>{fmtDate(p.endDate)}</b>
                      {p.status === 'Bitiyor' && <span className="font-semibold text-red-700"> · {p.daysLeft} gün kaldı</span>}</p>
                    <p className="text-sm text-zinc-500">{[p.company, p.policyNo && `No: ${p.policyNo}`, p.coverage].filter(Boolean).join(' · ')}</p>
                    <div className="mt-2 flex gap-3">
                      <button type="button" onClick={() => setForm({ ...emptyPolicy(), ...p, fieldId: p.fieldId ?? '', crop: p.fieldId ? '' : p.crop ?? '', policyNo: p.policyNo ?? '', company: p.company ?? '', coverage: p.coverage ?? '', note: p.note ?? '' })} className="inline-flex items-center gap-1 text-sm font-medium text-zinc-600"><Pencil className="size-3.5" />Düzenle</button>
                      {p.status === 'Bitti' || p.status === 'Bitiyor' ? <button type="button" onClick={() => setForm({ ...emptyPolicy(p.fieldId ?? ''), company: p.company ?? '', coverage: p.coverage ?? '', crop: p.fieldId ? '' : p.crop ?? '', startDate: p.endDate, endDate: addDays(p.endDate, 365) })} className="text-sm font-semibold text-forest-800">Yeniledim</button> : null}
                      <button type="button" onClick={() => setConfirm(p)} className="inline-flex items-center gap-1 text-sm font-medium text-zinc-600"><Trash2 className="size-3.5" />Sil</button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
        {d.uninsuredFields.length > 0 && (
          <section>
            <h2 className="mb-2 flex items-center gap-1.5 text-lg font-semibold"><ShieldAlert className="size-5 text-amber-700" />Sigortası görünmeyen araziler</h2>
            <ul className="divide-y divide-zinc-100 rounded-2xl bg-white ring-1 ring-zinc-200">
              {d.uninsuredFields.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{f.name}</span><span className="text-sm text-zinc-500">{f.crop} · {fmtNum(f.areaDecare, 1)} dönüm</span></span>
                  <button type="button" onClick={() => setForm(emptyPolicy(f.id))} className="h-10 shrink-0 rounded-xl px-3 text-sm font-semibold text-forest-800 ring-1 ring-zinc-300">Poliçe gir</button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </>}
      <section>
        <h2 className="mb-2 text-lg font-semibold">TARSİM sigorta türleri ve dönemleri</h2>
        <ProgramList kind="Sigorta" emptyText="Ürünlerinize uygun sigorta dönemi bulunamadı" />
      </section>

      <Sheet open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Poliçeyi düzenle' : 'Poliçe ekle'}>
        {form && (
          <form onSubmit={save} className="space-y-3">
            <Select label="Arazi" value={form.fieldId} onChange={set('fieldId')}>
              <option value="">Arazi seçmeden (ürün yazın)</option>
              {(fields.data ?? []).map((f) => <option key={f.id} value={f.id}>{f.name} · {f.crop}</option>)}
            </Select>
            {!form.fieldId && <Input label="Ürün" value={form.crop} onChange={set('crop')} placeholder="Örn. Buğday" />}
            <div className="grid grid-cols-2 gap-3">
              <Input label="Başlangıç" type="date" required value={form.startDate} onChange={set('startDate')} />
              <Input label="Bitiş" type="date" required value={form.endDate} onChange={set('endDate')} />
            </div>
            <Input label="Sigorta şirketi" hint="(isteğe bağlı)" value={form.company} onChange={set('company')} />
            <Input label="Poliçe no" hint="(isteğe bağlı)" value={form.policyNo} onChange={set('policyNo')} />
            <Input label="Teminatlar" hint="(isteğe bağlı)" value={form.coverage} onChange={set('coverage')} />
            <Textarea label="Not" hint="(isteğe bağlı)" value={form.note} onChange={set('note')} />
            <Button type="submit" className="h-14 w-full text-lg" loading={busy}>Kaydet</Button>
          </form>
        )}
      </Sheet>
      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="Poliçe silinsin mi?">
        <p className="text-base">Bu poliçe için hatırlatma yapılmayacak.</p>
        <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setConfirm(null)}>Vazgeç</Button><Button variant="danger" className="flex-1" onClick={remove}>Sil</Button></div>
      </Sheet>
    </div>
  )
}

/** Tek program sayfası (takvimden ve bildirimden açılır). */
function ProgramDetail({ id }) {
  const p = useLoad(() => supportApi.get(id), [id])
  return (
    <div>
      <Link to={p.data?.kind === 'Sigorta' ? '/sigorta' : '/destekler'} className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" />Tüm programlar</Link>
      <ErrorBox error={p.error} />
      {p.loading ? <Spinner /> : p.data && <ProgramCard p={p.data} open />}
    </div>
  )
}

export default function Supports({ tab: initial = 'destek' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isEngineer } = useAuth()
  const [tab, setTab] = useState(initial)
  if (id) return <ProgramDetail id={id} />
  const change = (v) => { setTab(v); navigate(v === 'sigorta' ? '/sigorta' : '/destekler', { replace: true }) }
  return (
    <div className="text-[15px]">
      <PageTitle title="Destek, hibe ve sigorta" sub="Başvuru tarihleri, size uygun olanlar ve tarım sigortası (TARSİM)" />
      {!isEngineer && <Tabs value={tab} onChange={change} tabs={[{ value: 'destek', label: 'Destek ve hibeler' }, { value: 'sigorta', label: 'Sigorta (TARSİM)' }]} />}
      <div className="mb-4"><NotifyCard compact /></div>
      {tab === 'sigorta' && !isEngineer ? <Insurance /> : <ProgramList emptyText="Şu an size uygun açık bir program görünmüyor" />}
    </div>
  )
}
