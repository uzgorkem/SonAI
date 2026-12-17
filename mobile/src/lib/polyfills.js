// Örnek veri katmanı tarayıcı için yazıldı; telefonda eksik olan birkaç tarayıcı nesnesini tamamlar.
import AsyncStorage from '@react-native-async-storage/async-storage'

if (typeof globalThis.EventTarget === 'undefined') {
  globalThis.EventTarget = class {
    constructor() { this._l = {} }
    addEventListener(t, fn) { (this._l[t] ||= new Set()).add(fn) }
    removeEventListener(t, fn) { this._l[t]?.delete(fn) }
    dispatchEvent(e) { this._l[e.type]?.forEach((fn) => fn(e)); return true }
  }
}
if (typeof globalThis.CustomEvent === 'undefined') {
  globalThis.CustomEvent = class { constructor(type, o = {}) { this.type = type; this.detail = o.detail } }
}

// localStorage: bellekte tutulur, arka planda telefona yazılır. Açılışta hydrateStorage ile doldurulur.
const mem = {}
const timers = {}
const writeLater = (k) => {
  clearTimeout(timers[k])
  timers[k] = setTimeout(() => { k in mem ? AsyncStorage.setItem(k, mem[k]) : AsyncStorage.removeItem(k) }, 400)
}
const hasBrowserStorage = (() => { try { return typeof window !== 'undefined' && !!window.localStorage } catch { return false } })()
if (!hasBrowserStorage) {
  globalThis.localStorage = {
    getItem: (k) => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); writeLater(k) },
    removeItem: (k) => { delete mem[k]; writeLater(k) },
  }
}

export async function hydrateStorage(keys) {
  if (hasBrowserStorage) return
  const pairs = await AsyncStorage.multiGet(keys)
  pairs.forEach(([k, v]) => { if (v != null) mem[k] = v })
}
