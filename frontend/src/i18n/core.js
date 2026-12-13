// Çok dilli arayüz (Türkçe varsayılan, İngilizce, Almanca).
// Anahtarlar Türkçe kaynak metnin kendisidir: kod Türkçe yazılmaya devam eder, çeviri JSX çalışma zamanında yapılır
// (bkz. jsx-runtime.js). Sözlükte olmayan metin Türkçe kalır. {0}, {1}… içeren anahtarlar kalıp olarak eşleşir.
import en from './en.json'
import de from './de.json'

export const LANGS = [
  { code: 'tr', label: 'Türkçe', short: 'TR', locale: 'tr-TR' },
  { code: 'en', label: 'English', short: 'EN', locale: 'en-GB' },
  { code: 'de', label: 'Deutsch', short: 'DE', locale: 'de-DE' },
]
const KEY = 'sonai.lang'
const DICTS = { en, de }
const pick = (c) => (LANGS.some((l) => l.code === c) ? c : 'tr')

let lang = pick(typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null)
const listeners = new Set()
if (typeof document !== 'undefined') document.documentElement.lang = lang

export const getLang = () => lang
/** Tarih/sayı biçimleri için yerel ayar. */
export const LOC = () => LANGS.find((l) => l.code === lang).locale
export const onLangChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
export function setLang(code) {
  code = pick(code)
  if (code === lang) return
  lang = code
  try { localStorage.setItem(KEY, code) } catch { /* yok */ }
  document.documentElement.lang = code
  cache.clear()
  listeners.forEach((fn) => fn(code))
}

// Kalıplar: "{0} okunmamış mesaj" → /^(.+?) okunmamış mesaj$/
const patterns = {}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function compiled(code) {
  if (patterns[code]) return patterns[code]
  const list = []
  for (const [k, v] of Object.entries(DICTS[code])) {
    if (!/\{\d\}/.test(k)) continue
    const order = []
    const re = new RegExp('^' + esc(k).replace(/\\\{(\d)\\\}/g, (_, n) => { order.push(+n); return '([\\s\\S]+?)' }) + '$')
    // Kısa kalıplar ("Ürün {0}") yalnızca tek kelimelik/sayısal parçalarla eşleşsin; cümleleri yutmasın.
    const short = k.replace(/\{\d\}/g, '').trim().length < 10
    list.push({ re, order, v, short })
  }
  return (patterns[code] = list)
}

const cache = new Map()
/** Türkçe metni seçili dile çevirir; bulunamazsa olduğu gibi döner. Baştaki/sondaki boşluk korunur. */
export function t(s, vars) {
  if (typeof s !== 'string') return s
  let out = s
  if (lang !== 'tr' && /\p{L}/u.test(s)) {
    const hit = cache.get(s)
    if (hit !== undefined) out = hit
    else {
      const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)
      const core = m[2].replace(/\s+/g, ' ')
      const d = DICTS[lang]
      let r = d[core]
      if (r === undefined) {
        for (const p of compiled(lang)) {
          const mm = p.re.exec(core)
          if (mm && p.short && mm.slice(1).some((x) => (x.match(/\p{L}+/gu) || []).length > 1 && t(x) === x)) continue
          if (mm) { r = p.v.replace(/\{(\d)\}/g, (_, n) => t(mm[p.order.indexOf(+n) + 1] ?? '')); break }
        }
      }
      out = r === undefined ? s : m[1] + r + m[3]
      if (cache.size > 8000) cache.clear()
      cache.set(s, out)
    }
  }
  return vars ? out.replace(/\{(\w+)\}/g, (a, k) => (k in vars ? vars[k] : a)) : out
}

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'label', 'sub', 'hint', 'linkLabel', 'name']
/** JSX çalışma zamanı kancası: metin çocukları ve metin öznitelikleri çevrilir. */
export function txProps(type, props) {
  if (lang === 'tr' || !props || props['data-notr']) return props
  let out = props
  const set = (k, v) => { if (out === props) out = { ...props }; out[k] = v }
  const c = props.children
  if (typeof c === 'string') {
    const v = t(c)
    if (v !== c) {
      set('children', v)
      // <option>{'Buğday'}</option>: değer çevrilmiş metin olmasın, kaynaktaki Türkçe kalsın.
      if (type === 'option' && props.value === undefined) out.value = c
    }
  } else if (Array.isArray(c) && c.some((x) => typeof x === 'string')) {
    const arr = c.map((x) => (typeof x === 'string' ? t(x) : x))
    if (arr.some((x, i) => x !== c[i])) set('children', arr)
  }
  for (const a of ATTRS) if (typeof props[a] === 'string') { const v = t(props[a]); if (v !== props[a]) set(a, v) }
  return out
}
