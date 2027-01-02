// Ortak arayüz parçaları: kart, düğme, seçenek, giriş kutusu, boş durum, yükleniyor, bildirim (toast).
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Animated, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { C, R } from './theme'

export function Screen({ children, refreshing, onRefresh, padded = true, edges = ['bottom'], scroll = true, contentStyle }) {
  if (!scroll) return <SafeAreaView edges={edges} style={s.screen}>{children}</SafeAreaView>
  return (
    <SafeAreaView edges={edges} style={s.screen}>
      <ScrollView
        contentContainerStyle={[padded && { padding: 16, paddingBottom: 32 }, contentStyle]}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} colors={[C.forest800]} /> : undefined}
      >{children}</ScrollView>
    </SafeAreaView>
  )
}

export const Card = ({ children, style, tone }) => (
  <View style={[s.card, tone && TONES[tone], style]}>{children}</View>
)
const TONES = {
  danger: { backgroundColor: C.red50, borderColor: C.red200 },
  warning: { backgroundColor: C.amber50, borderColor: C.amber200 },
  sky: { backgroundColor: C.sky50, borderColor: C.sky100 },
  forest: { backgroundColor: C.forest50, borderColor: C.forest100 },
}

export const H2 = ({ children, style }) => <Text style={[s.h2, style]}>{children}</Text>
export const P = ({ children, style, muted, numberOfLines }) => <Text numberOfLines={numberOfLines} style={[s.p, muted && { color: C.muted, fontSize: 14 }, style]}>{children}</Text>

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon: Icon, style, big }) {
  const v = BTN[variant]
  return (
    <Pressable
      accessibilityRole="button" onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, big && { minHeight: 56 }, v.box, (disabled || loading) && { opacity: 0.5 }, pressed && { opacity: 0.85 }, style]}
    >
      {loading ? <ActivityIndicator color={v.text.color} /> : (
        <>
          {Icon && <Icon size={20} color={v.text.color} />}
          <Text style={[s.btnText, big && { fontSize: 18 }, v.text]}>{title}</Text>
        </>
      )}
    </Pressable>
  )
}
const BTN = {
  primary: { box: { backgroundColor: C.forest800 }, text: { color: '#fff' } },
  secondary: { box: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.zinc300 }, text: { color: C.text } },
  danger: { box: { backgroundColor: C.red700 }, text: { color: '#fff' } },
  ghost: { box: { backgroundColor: 'transparent' }, text: { color: C.forest800 } },
}

/** Büyük seçenek düğmesi (ör. iş türü, arazi). */
export const Choice = ({ active, onPress, label, style }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }}
    style={[s.choice, active ? { backgroundColor: C.forest800, borderColor: C.forest800 } : null, style]}>
    <Text style={[s.choiceText, active && { color: '#fff' }]}>{label}</Text>
  </Pressable>
)

export function Input({ label, hint, multiline, style, ...rest }) {
  return (
    <View style={style}>
      {label && <Text style={s.label}>{label}</Text>}
      <TextInput
        placeholderTextColor={C.muted} multiline={multiline}
        style={[s.input, multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 }]}
        {...rest}
      />
      {hint && <Text style={s.hint}>{hint}</Text>}
    </View>
  )
}

export const Badge = ({ label, color = C.forest800, bg = C.forest50 }) => (
  <View style={[s.badge, { backgroundColor: bg }]}><Text style={[s.badgeText, { color }]}>{label}</Text></View>
)

export const Spinner = ({ label }) => (
  <View style={{ padding: 24, alignItems: 'center', gap: 8 }}>
    <ActivityIndicator size="large" color={C.forest800} />
    {label && <Text style={{ color: C.muted }}>{label}</Text>}
  </View>
)

export const Empty = ({ icon: Icon, title, text, children }) => (
  <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
    {Icon && <Icon size={44} color={C.forest700} strokeWidth={1.5} />}
    <Text style={[s.h2, { marginTop: 10, textAlign: 'center' }]}>{title}</Text>
    {text && <Text style={[s.p, { color: C.sub, textAlign: 'center', marginTop: 4 }]}>{text}</Text>}
    {children && <View style={{ marginTop: 14, alignSelf: 'stretch' }}>{children}</View>}
  </Card>
)

export const ErrorBox = ({ error, onRetry }) => (
  <Card tone="danger">
    <Text style={[s.p, { color: C.red700, fontWeight: '600' }]}>{error?.message || String(error)}</Text>
    {onRetry && <Button title="Tekrar dene" variant="secondary" onPress={onRetry} style={{ marginTop: 10 }} />}
  </Card>
)

/** Bir API çağrısını yükler; yenile (reload) ve aşağı çekip yenileme için durum verir. */
export function useLoad(fn, deps = []) {
  const [st, setSt] = useState({ data: null, loading: true, error: null })
  const alive = useRef(true)
  const run = useCallback(async () => {
    setSt((x) => ({ ...x, loading: true, error: null }))
    try { const data = await fn(); if (alive.current) setSt({ data, loading: false, error: null }) }
    catch (error) { if (alive.current) setSt((x) => ({ ...x, loading: false, error })) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { alive.current = true; run(); return () => { alive.current = false } }, [run])
  return { ...st, reload: run }
}

// --- Bildirim (toast) ---
const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const op = useRef(new Animated.Value(0)).current
  const timer = useRef(null)
  const show = useCallback((text, kind = 'ok') => {
    if (!text) return
    clearTimeout(timer.current)
    setMsg({ text, kind })
    Animated.timing(op, { toValue: 1, duration: 150, useNativeDriver: true }).start()
    timer.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setMsg(null)), 3200)
  }, [op])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <Animated.View pointerEvents="none" style={[s.toast, { opacity: op }, msg.kind === 'error' && { backgroundColor: C.red700 }]}>
          <Text style={s.toastText}>{msg.text}</Text>
        </Animated.View>
      )}
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  card: { backgroundColor: C.card, borderRadius: R.card, borderWidth: 1, borderColor: C.line, padding: 16 },
  h2: { fontSize: 19, fontWeight: '700', color: C.text },
  p: { fontSize: 16, color: C.text, lineHeight: 22 },
  btn: { minHeight: 50, borderRadius: R.btn, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  btnText: { fontSize: 16, fontWeight: '700' },
  choice: { minHeight: 50, paddingHorizontal: 14, borderRadius: R.btn, borderWidth: 2, borderColor: C.zinc300, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontSize: 16, fontWeight: '600', color: C.text, textAlign: 'center' },
  label: { fontSize: 15, fontWeight: '600', color: C.text, marginBottom: 6 },
  hint: { fontSize: 13, color: C.muted, marginTop: 4 },
  input: { minHeight: 52, borderWidth: 1, borderColor: C.zinc300, borderRadius: R.btn, paddingHorizontal: 14, fontSize: 17, color: C.text, backgroundColor: '#fff' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 13, fontWeight: '700' },
  toast: { position: 'absolute', left: 16, right: 16, bottom: 96, backgroundColor: C.forest900, borderRadius: 14, padding: 14, elevation: 6 },
  toastText: { color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' },
})
