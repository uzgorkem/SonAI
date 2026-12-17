// Takvim ve hatırlatıcılar: çiftçinin planladığı işler + reçete son günleri + destek/hibe/sigorta tarihleri.
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { calendarApi, fieldsApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { ACTIVITY, fmtDate } from '../../constants'
import { Button, Empty, ErrorBox, Input, PageTitle, Select, Sheet, Spinner, Textarea, cx, useLoad, useToast } from '../../components/ui'
import { LOC } from '../../i18n/core'
import { addDays, daysUntil, isoDay, whenText } from '../../lib/reminders'
import { IcsButton, KIND, NotifyCard, REMIND_OPTIONS, TASK_TYPES, kindOf } from './planBits'

const WEEK = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz']

/** Ay görünümü: her günde o günün olayları renkli nokta olarak. */
function Month({ month, setMonth, byDay, selected, onSelect }) {
  const first = new Date(month + '-01T12:00:00')
  const offset = (first.getDay() + 6) % 7
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const today = isoDay()
  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)]
  const shift = (n) => { const d = new Date(first); d.setMonth(d.getMonth() + n); setMonth(isoDay(d).slice(0, 7)) }
  return (
    <section className="rounded-2xl bg-white p-3 ring-1 ring-zinc-200" aria-label="Ay görünümü">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => shift(-1)} className="grid size-10 place-items-center rounded-lg hover:bg-zinc-100" aria-label="Önceki ay"><ChevronLeft className="size-5" /></button>
        <p className="font-semibold capitalize">{first.toLocaleDateString(LOC(), { month: 'long', year: 'numeric' })}</p>
        <button type="button" onClick={() => shift(1)} className="grid size-10 place-items-center rounded-lg hover:bg-zinc-100" aria-label="Sonraki ay"><ChevronRight className="size-5" /></button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {WEEK.map((w) => <span key={w} className="pb-1 text-xs font-medium text-zinc-500">{w}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />
          const ev = byDay[d] ?? []
          return (
            <button key={d} type="button" onClick={() => onSelect(selected === d ? null : d)}
              className={cx('flex h-12 flex-col items-center justify-start rounded-lg pt-1.5 text-sm tabular-nums',
                selected === d ? 'bg-forest-800 text-white' : d === today ? 'bg-forest-50 font-bold text-forest-900 ring-1 ring-forest-300' : 'hover:bg-zinc-50')}>
              {+d.slice(8)}
              <span className="mt-1 flex gap-0.5">{ev.slice(0, 3).map((e) => <span key={e.key} className={cx('size-1.5 rounded-full', e.done ? 'bg-zinc-300' : selected === d ? 'bg-white' : KIND[e.kind]?.dot)} />)}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function EventRow({ e, onDone, onEdit, onDelete }) {
  const k = kindOf(e)
  const n = daysUntil(e.date)
  const late = e.kind === 'Gorev' && !e.done && n < 0
  return (
    <li className={cx('flex items-start gap-3 rounded-2xl bg-white p-3 ring-1', late ? 'ring-red-200' : 'ring-zinc-200', e.done && 'opacity-60')}>
      {e.kind === 'Gorev' ? (
        <button type="button" onClick={() => onDone(e)} aria-label={e.done ? 'Yapılmadı olarak işaretle' : 'Yaptım'} title={e.done ? 'Yapılmadı' : 'Yaptım'}
          className={cx('mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ring-2', e.done ? 'bg-forest-700 text-white ring-forest-700' : 'text-transparent ring-zinc-300 hover:text-zinc-300')}>
          <Check className="size-5" />
        </button>
      ) : <span className={cx('mt-0.5 grid size-9 shrink-0 place-items-center rounded-full', k.soft)}><k.icon className="size-5" /></span>}
      <div className="min-w-0 flex-1">
        <p className={cx('text-[15px] font-semibold leading-snug', e.done && 'line-through')}>{e.title}</p>
        <p className="text-sm text-zinc-600">
          <span className={cx('font-medium', late || (n >= 0 && n <= 1 && !e.done) ? 'text-red-700' : 'text-zinc-800')}>{whenText(e.date)}</span>
          {' · '}{fmtDate(e.date)}{e.fieldName && e.kind === 'Gorev' ? ` · ${e.fieldName}` : ''}
        </p>
        {e.text && <p className="mt-0.5 text-sm text-zinc-600">{e.text}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500"><span className={cx('size-2 rounded-full', !k.color && k.dot)} style={k.color ? { background: k.color } : undefined} />{k.label}</span>
          {e.link && e.kind !== 'Gorev' && <Link to={e.link} className="text-sm font-semibold text-forest-800">Aç</Link>}
          {e.kind === 'Gorev' && <>
            <button type="button" onClick={() => onEdit(e)} className="inline-flex items-center gap-1 text-sm font-medium text-zinc-600"><Pencil className="size-3.5" />Düzenle</button>
            <button type="button" onClick={() => onDelete(e)} className="inline-flex items-center gap-1 text-sm font-medium text-zinc-600"><Trash2 className="size-3.5" />Sil</button>
          </>}
        </div>
      </div>
    </li>
  )
}

/** Hatırlatıcı ekleme/düzenleme formu. */
export function ReminderSheet({ open, initial, fields, onClose, onSaved }) {
  const toast = useToast()
  const [f, setF] = useState(initial)
  const [busy, setBusy] = useState(false)
  if (open && f !== initial && f?.__for !== initial?.__for) setF(initial)
  if (!open || !f) return null
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async (ev) => {
    ev.preventDefault(); setBusy(true)
    try {
      const dto = { fieldId: f.fieldId ? +f.fieldId : null, type: f.type, title: f.title || null, date: f.date, remindDaysBefore: +f.remindDaysBefore, note: f.note || null }
      const r = f.id ? await calendarApi.update(f.id, dto) : await calendarApi.add(dto)
      toast(r.message); onSaved()
    } catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  return (
    <Sheet open={open} onClose={onClose} title={f.id ? 'Hatırlatıcıyı düzenle' : 'Hatırlatıcı ekle'}>
      <form onSubmit={save} className="space-y-4">
        <div>
          <p className="mb-1.5 text-sm font-medium text-zinc-700">Ne yapılacak?</p>
          <div className="flex flex-wrap gap-2">
            {TASK_TYPES.map((t) => (
              <button key={t} type="button" onClick={() => setF({ ...f, type: t })}
                className={cx('h-11 rounded-xl px-3 text-sm font-medium ring-1', f.type === t ? 'bg-forest-800 text-white ring-forest-800' : 'bg-white ring-zinc-300')}>{ACTIVITY[t].label}</button>
            ))}
          </div>
        </div>
        {fields?.length > 0 && (
          <Select label="Arazi" value={f.fieldId ?? ''} onChange={set('fieldId')}>
            <option value="">Arazi seçmeden</option>
            {fields.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.crop}</option>)}
          </Select>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Input label="Tarih" type="date" required value={f.date} onChange={set('date')} />
          <Select label="Hatırlat" value={f.remindDaysBefore} onChange={set('remindDaysBefore')}>
            {REMIND_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </div>
        <Input label="Başlık" hint="(isteğe bağlı)" value={f.title} onChange={set('title')} placeholder={ACTIVITY[f.type]?.label} maxLength={150} />
        <Textarea label="Not" hint="(isteğe bağlı)" value={f.note} onChange={set('note')} placeholder="Örn. Üre, dekara 10 kg. Yağmurdan önce." maxLength={1000} />
        <p className="text-sm text-zinc-500">Bildirimler açıksa {+f.remindDaysBefore > 0 ? `${REMIND_OPTIONS.find((o) => o.value === +f.remindDaysBefore)?.label.toLowerCase()} ve ` : ''}o gün sabah telefonunuza hatırlatma gelir.</p>
        <Button type="submit" className="h-14 w-full text-lg" loading={busy}>Kaydet</Button>
      </form>
    </Sheet>
  )
}

export const newReminder = (preset = {}) => ({ __for: Date.now(), id: null, fieldId: '', type: 'Gubreleme', title: '', date: addDays(isoDay(), 1), remindDaysBefore: 1, note: '', ...preset })

export default function Calendar() {
  const toast = useToast()
  const { isEngineer } = useAuth()
  const range = useMemo(() => [addDays(isoDay(), -60), addDays(isoDay(), 400)], [])
  const cal = useLoad(() => calendarApi.list(range[0], range[1]), [range])
  const fields = useLoad(() => (isEngineer ? Promise.resolve([]) : fieldsApi.list()), [isEngineer])
  const [month, setMonth] = useState(isoDay().slice(0, 7))
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('all')
  const [form, setForm] = useState(null)
  const [showDone, setShowDone] = useState(false)
  const [confirm, setConfirm] = useState(null)

  const events = useMemo(() => (cal.data ?? []).filter((e) => filter === 'all' || (filter === 'Gorev' ? e.kind === 'Gorev' : filter === 'Recete' ? e.kind === 'Recete' : !['Gorev', 'Recete'].includes(e.kind))), [cal.data, filter])
  const byDay = useMemo(() => events.reduce((m, e) => ((m[e.date] ??= []).push(e), m), {}), [events])
  const today = isoDay()
  const late = events.filter((e) => e.kind === 'Gorev' && !e.done && e.date < today)
  const upcoming = events.filter((e) => e.date >= today && !e.done)
  const done = events.filter((e) => e.done).sort((a, b) => b.date.localeCompare(a.date))

  const toggle = async (e) => {
    try {
      const r = e.done ? await calendarApi.undone(e.reminderId) : await calendarApi.done(e.reminderId, !!e.fieldId)
      toast(r.message); cal.reload()
    } catch (x) { toast(x.message, 'error') }
  }
  const remove = async () => {
    try { const r = await calendarApi.remove(confirm.reminderId); toast(r.message); setConfirm(null); cal.reload() } catch (x) { toast(x.message, 'error') }
  }
  const edit = (e) => setForm(newReminder({ id: e.reminderId, fieldId: e.fieldId ?? '', type: e.taskType, title: e.title, date: e.date, remindDaysBefore: Math.max(0, ...e.remindOffsets), note: e.text ?? '' }))
  const rows = (list) => <ul className="space-y-2">{list.map((e) => <EventRow key={e.key} e={e} onDone={toggle} onEdit={edit} onDelete={setConfirm} />)}</ul>

  return (
    <div className="text-[15px]">
      <PageTitle title="Takvim" sub={isEngineer ? 'Çiftçilerinizin reçete son günleri ve kendi hatırlatıcılarınız' : 'Ekim, gübre, ilaç, reçete, destek ve sigorta tarihleri'}
        action={<Button size="sm" onClick={() => setForm(newReminder({ date: selected && selected >= today ? selected : addDays(today, 1) }))}><Plus className="size-4" />Hatırlatıcı</Button>} />
      <NotifyCard />
      <ErrorBox error={cal.error} />

      <div className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {[['all', 'Hepsi'], ['Gorev', 'İşlerim'], ['Recete', 'Reçeteler'], ...(isEngineer ? [] : [['destek', 'Destek ve sigorta']])].map(([v, l]) => (
          <button key={v} type="button" onClick={() => setFilter(v)} className={cx('h-10 shrink-0 rounded-full px-4 text-sm font-medium', filter === v ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-700 ring-1 ring-zinc-200')}>{l}</button>
        ))}
      </div>

      {cal.loading && !cal.data ? <Spinner /> : (
        <div className="mt-3 grid gap-5 md:grid-cols-[minmax(0,20rem)_1fr] md:items-start">
          <div className="space-y-3 md:sticky md:top-6">
            <Month month={month} setMonth={setMonth} byDay={byDay} selected={selected} onSelect={setSelected} />
            <IcsButton className="w-full" events={upcoming} name="sonai-takvim" label="Tümünü telefon takvimine aktar" />
          </div>
          <div className="min-w-0 space-y-5">
            {selected ? (
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-lg font-semibold">{fmtDate(selected)}</h2>
                  <button type="button" onClick={() => setSelected(null)} className="text-sm font-medium text-forest-800">Tümünü göster</button>
                </div>
                {(byDay[selected] ?? []).length ? rows(byDay[selected]) : (
                  <Empty icon={CalendarDays} title="Bu gün için kayıt yok">
                    {selected >= today && <button type="button" onClick={() => setForm(newReminder({ date: selected }))} className="mt-2 font-semibold text-forest-800">Bu güne hatırlatıcı ekle</button>}
                  </Empty>
                )}
              </section>
            ) : <>
              {late.length > 0 && <section><h2 className="mb-2 text-lg font-semibold text-red-800">Tarihi geçen işler ({late.length})</h2>{rows(late)}</section>}
              <section>
                <h2 className="mb-2 text-lg font-semibold">Yaklaşanlar</h2>
                {upcoming.length ? rows(upcoming.slice(0, 40)) : <Empty icon={CalendarDays} title="Yaklaşan bir şey yok">Ekim, gübreleme ya da ilaçlama için hatırlatıcı ekleyebilirsiniz.</Empty>}
              </section>
              {done.length > 0 && (
                <section>
                  <button type="button" onClick={() => setShowDone(!showDone)} className="h-10 text-sm font-medium text-zinc-600">{showDone ? 'Yapılanları gizle' : `Yapılanları göster (${done.length})`}</button>
                  {showDone && rows(done)}
                </section>
              )}
            </>}
          </div>
        </div>
      )}

      <ReminderSheet open={!!form} initial={form} fields={fields.data ?? []} onClose={() => setForm(null)} onSaved={() => { setForm(null); cal.reload() }} />
      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="Hatırlatıcı silinsin mi?">
        <p className="text-base">“{confirm?.title}” silinecek.</p>
        <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setConfirm(null)}>Vazgeç</Button><Button variant="danger" className="flex-1" onClick={remove}>Sil</Button></div>
      </Sheet>
    </div>
  )
}
