import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, FileCheck2, GraduationCap, Tractor, Upload } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { DISTRICTS, isValidTc, normalizePhone } from '../constants'
import { Button, Input, Select, cx, useToast } from '../components/ui'

const MAX_DIPLOMA = 5 * 1024 * 1024
const NAME_RE = /^[\p{L}][\p{L}\s'.-]{1,59}$/u
const DIPLOMA_EXT = ['pdf', 'jpg', 'jpeg', 'png']

/** Rol bazlı kayıt: çiftçi (ad, soyad, telefon) / ziraat mühendisi (+ firma, T.C. kimlik, diploma). */
export default function Register({ onBack }) {
  const { register } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [role, setRole] = useState('Farmer')
  const [f, setF] = useState({ firstName: '', lastName: '', phone: '', email: '', password: '', password2: '', companyName: '', nationalId: '', district: '' })
  const [diploma, setDiploma] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const eng = role === 'Engineer'
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrors({ ...errors, [k]: null }) }

  const validate = () => {
    const e = {}
    if (!NAME_RE.test(f.firstName.trim())) e.firstName = 'Ad en az 2 harf olmalıdır.'
    if (!NAME_RE.test(f.lastName.trim())) e.lastName = 'Soyad en az 2 harf olmalıdır.'
    if (!normalizePhone(f.phone)) e.phone = 'Geçerli bir cep telefonu girin (05XX XXX XX XX).'
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'Geçerli bir e-posta girin.'
    if (f.password.length < 8 || !/\p{L}/u.test(f.password) || !/\d/.test(f.password)) e.password = 'En az 8 karakter, harf ve rakam içermelidir.'
    if (f.password2 !== f.password) e.password2 = 'Şifreler aynı değil.'
    if (eng) {
      if (!f.companyName.trim()) e.companyName = 'Firma adı zorunludur.'
      if (!isValidTc(f.nationalId)) e.nationalId = f.nationalId.length !== 11 ? 'T.C. kimlik numarası 11 haneli olmalıdır.' : 'T.C. kimlik numarası geçersiz.'
      if (!diploma) e.diploma = 'Mühendislik diploması yüklenmesi zorunludur.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const pick = (e) => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    if (!DIPLOMA_EXT.includes(ext)) { setErrors({ ...errors, diploma: 'Sadece PDF, JPG veya PNG yükleyebilirsiniz.' }); return }
    if (file.size > MAX_DIPLOMA) { setErrors({ ...errors, diploma: 'Dosya en fazla 5 MB olabilir.' }); return }
    setDiploma(file); setErrors({ ...errors, diploma: null })
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    const fd = new FormData()
    fd.append('role', role)
    ;['firstName', 'lastName', 'password', 'email', 'district'].forEach((k) => f[k] && fd.append(k, f[k].trim()))
    fd.append('phone', normalizePhone(f.phone))
    if (eng) { fd.append('companyName', f.companyName.trim()); fd.append('nationalId', f.nationalId); fd.append('diploma', diploma) }
    setBusy(true)
    try {
      await register(fd)
      toast('Hesabınız oluşturuldu.')
      // Çiftçi ilk iş olarak arazisini çizer; isterse atlayabilir.
      navigate(eng ? '/' : '/araziler/yeni?ilk=1', { replace: true })
    } catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }

  const Err = ({ k }) => (errors[k] ? <p className="mt-1 text-xs text-red-700">{errors[k]}</p> : null)
  const field = (k, props) => <div><Input {...props} value={f[k]} onChange={set(k)} aria-invalid={!!errors[k]} /><Err k={k} /></div>

  return (
    <div className="min-h-full bg-cream px-4 py-8 md:py-14">
      <div className="mx-auto max-w-md">
        <button onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> Girişe dön</button>
        <h1 className="text-2xl font-semibold tracking-tight">Hesap oluştur</h1>
        <p className="mb-5 text-zinc-500">Hesap türünü seçin, istenen bilgiler buna göre değişir.</p>

        <div className="mb-5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Hesap türü">
          {[['Farmer', Tractor, 'Çiftçi', 'Arazilerimi yöneteceğim'], ['Engineer', GraduationCap, 'Ziraat mühendisi', 'Danışmanlık vereceğim']].map(([v, Icon, t, sub]) => (
            <button key={v} type="button" role="radio" aria-checked={role === v} onClick={() => { setRole(v); setErrors({}) }}
              className={cx('rounded-xl border p-3 text-left transition-colors', role === v ? 'border-forest-800 bg-forest-50 ring-1 ring-forest-800' : 'border-zinc-200 bg-white hover:border-zinc-300')}>
              <Icon className="mb-1 size-5 text-forest-800" /><span className="block font-medium">{t}</span><span className="text-xs text-zinc-500">{sub}</span>
            </button>
          ))}
        </div>

        <form className="space-y-3" onSubmit={submit} noValidate>
          <div className="grid grid-cols-2 gap-3">
            {field('firstName', { label: 'Ad', autoComplete: 'given-name', required: true })}
            {field('lastName', { label: 'Soyad', autoComplete: 'family-name', required: true })}
          </div>
          {field('phone', { label: 'Telefon numarası', type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '05XX XXX XX XX', required: true })}
          {eng && (
            <>
              {field('companyName', { label: 'Firma adı', autoComplete: 'organization', required: true })}
              <div>
                <Input label="T.C. kimlik numarası" inputMode="numeric" maxLength={11} value={f.nationalId} aria-invalid={!!errors.nationalId}
                  onChange={(e) => { setF({ ...f, nationalId: e.target.value.replace(/\D/g, '').slice(0, 11) }); setErrors({ ...errors, nationalId: null }) }} />
                {f.nationalId.length === 11 && !errors.nationalId && (isValidTc(f.nationalId)
                  ? <p className="mt-1 text-xs text-forest-800">Numara geçerli.</p> : <p className="mt-1 text-xs text-red-700">T.C. kimlik numarası geçersiz.</p>)}
                <Err k="nationalId" />
              </div>
              <div>
                <span className="mb-1.5 block text-sm font-medium text-zinc-700">Mühendislik diploması <span className="font-normal text-zinc-500">(PDF, JPG, PNG · en çok 5 MB)</span></span>
                <label className={cx('flex cursor-pointer items-center gap-3 rounded-lg border border-dashed px-3 py-3', errors.diploma ? 'border-red-400 bg-red-50' : 'border-zinc-300 bg-white hover:bg-zinc-50')}>
                  {diploma ? <FileCheck2 className="size-5 text-forest-800" /> : <Upload className="size-5 text-zinc-500" />}
                  <span className="min-w-0 flex-1 truncate text-sm">{diploma ? `${diploma.name} · ${(diploma.size / 1024).toFixed(0)} KB` : 'Dosya seçin'}</span>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="sr-only" onChange={pick} aria-label="Diploma dosyası" />
                </label>
                <Err k="diploma" />
              </div>
            </>
          )}
          {field('email', { label: 'E-posta', hint: '(isteğe bağlı)', type: 'email', autoComplete: 'email' })}
          <Select label="İlçe" hint="(isteğe bağlı)" value={f.district} onChange={set('district')}><option value="">Seçin…</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</Select>
          <div className="grid grid-cols-2 gap-3">
            {field('password', { label: 'Şifre', type: 'password', autoComplete: 'new-password', required: true })}
            {field('password2', { label: 'Şifre (tekrar)', type: 'password', autoComplete: 'new-password', required: true })}
          </div>
          <p className="text-xs text-zinc-500">Girişte telefon numaranızı{f.email ? ' veya e-postanızı' : ''} kullanacaksınız.{eng && ' T.C. kimlik numaranız ve diplomanız yalnızca doğrulama için saklanır, diğer kullanıcılara gösterilmez.'}</p>
          <Button className="w-full" size="lg" loading={busy}>Hesabı oluştur</Button>
        </form>
      </div>
    </div>
  )
}
