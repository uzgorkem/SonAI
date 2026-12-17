// Çiftçi ana sayfası: dikkat edilecekler, bugünün havası, büyük işlem düğmeleri, yapılacaklar, arazilerim.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import {
  AlertTriangle, CalendarDays, ChevronRight, ClipboardCheck, ClipboardList, CloudSun, Map, MessageCircle, Plus, Snowflake,
} from 'lucide-react-native'
import { alertsApi, calendarApi, fieldsApi, prescriptionsApi, weatherApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { useChat } from '../../context/ChatContext'
import { Badge, Card, Empty, ErrorBox, H2, Screen, Spinner, useLoad } from '../../components/ui'
import { C } from '../../components/theme'
import { dayLook, r0, todayNotes, weekday } from '../../lib/weather'
import { addDays, isoDay, whenText } from '../../lib/dates'
import { ACTIVITY, fmtNum } from '../../lib/constants'

/** Arazilerin hava durumu (en çok 6 arazi). */
function useFieldWeather(fields) {
  const [map, setMap] = useState({})
  const [loading, setLoading] = useState(true)
  const ids = (fields ?? []).slice(0, 6).map((f) => f.id).join(',')
  useEffect(() => {
    if (!fields) return
    let alive = true
    setLoading(true)
    Promise.all(fields.slice(0, 6).map((f) => weatherApi.byField(f.id).then((w) => [f.id, w]).catch(() => null)))
      .then((list) => { if (alive) { setMap(Object.fromEntries(list.filter(Boolean))); setLoading(false) } })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids])
  return { map, loading }
}

function WeatherHero({ fields, weather, loading }) {
  const router = useRouter()
  const [sel, setSel] = useState(0)
  const list = fields.filter((f) => weather[f.id])
  if (loading) return <Card tone="sky"><Spinner label="Hava durumu yükleniyor…" /></Card>
  const f = list[Math.min(sel, list.length - 1)]
  const w = f && weather[f.id]
  if (!w) return null
  const days = w.forecast.slice(0, 6)
  const today = days[0]
  const look = dayLook(today)
  return (
    <Card tone="sky">
      {list.length > 1 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {list.map((x, i) => (
            <Pressable key={x.id} onPress={() => setSel(i)} style={[st.pill, i === sel && { backgroundColor: C.sky800, borderColor: C.sky800 }]}>
              <Text style={[st.pillText, i === sel && { color: '#fff' }]}>{x.name}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <look.icon size={60} color={C.sky700} strokeWidth={1.5} />
        <View>
          <Text style={{ fontSize: 48, fontWeight: '700', color: C.text }}>{r0(today.tempMax)}°</Text>
          <Text style={{ fontSize: 16, color: C.sub }}>{look.text} · gece {r0(today.tempMin)}°</Text>
        </View>
      </View>
      {todayNotes(w).map((n) => <Text key={n} style={st.note}>{n}</Text>)}
      <View style={{ flexDirection: 'row', gap: 4, marginTop: 14 }}>
        {days.slice(1).map((d) => {
          const L = dayLook(d)
          return (
            <View key={d.date} style={st.day}>
              <Text style={{ fontSize: 12, color: C.muted, fontWeight: '600' }}>{weekday(d.date)}</Text>
              <L.icon size={22} color={C.sky700} style={{ marginVertical: 4 }} />
              <Text style={{ fontSize: 14, fontWeight: '700' }}>{r0(d.tempMax)}° <Text style={{ fontWeight: '400', color: C.muted }}>{r0(d.tempMin)}°</Text></Text>
            </View>
          )
        })}
      </View>
      <Pressable onPress={() => router.push({ pathname: '/hava', params: { fieldId: f.id } })} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
        <Text style={{ color: C.sky800, fontWeight: '700', fontSize: 15 }}>Ayrıntılı hava durumu</Text><ChevronRight size={18} color={C.sky800} />
      </Pressable>
    </Card>
  )
}

/** En önemli uyarılar: don, kritik uyarılar, süresi yaklaşan reçeteler, geciken işler. */
function buildUrgent({ fields, weather, alerts, rx, calendar }) {
  const out = []
  const frost = fields.filter((f) => weather[f.id]?.forecast?.slice(0, 3).some((d) => d.tempMin <= 0))
  if (frost.length) out.push({ key: 'frost', level: 'danger', icon: Snowflake, title: 'Don riski', text: `${frost.map((f) => f.name).join(', ')}: önümüzdeki 3 gün gece sıcaklığı 0° altına iniyor.` })
  alerts.filter((a) => a.severity === 'Kritik').slice(0, 2).forEach((a) => out.push({ key: `a${a.id}`, level: 'danger', icon: AlertTriangle, title: a.title, text: a.message }))
  rx.filter((p) => ['Onaylandi', 'KismenUygulandi'].includes(p.status) && p.validUntil && p.validUntil.slice(0, 10) <= addDays(isoDay(), 3))
    .forEach((p) => out.push({ key: `r${p.id}`, level: 'warning', icon: ClipboardList, title: `Reçete son günü yaklaşıyor: ${p.fieldName ?? ''}`, text: `${p.target || p.crop || 'Reçete'} · ${whenText(p.validUntil.slice(0, 10))}`, to: '/receteler' }))
  const late = calendar.filter((e) => e.kind === 'Gorev' && !e.done && e.date < isoDay())
  if (late.length) out.push({ key: 'late', level: 'warning', icon: CalendarDays, title: `${late.length} iş gecikti`, text: late.slice(0, 2).map((e) => e.title).join(', '), to: '/takvim' })
  alerts.filter((a) => a.severity === 'Uyari').slice(0, 1).forEach((a) => out.push({ key: `a${a.id}`, level: 'warning', icon: AlertTriangle, title: a.title, text: a.message }))
  return out
}

function Attention({ items }) {
  const router = useRouter()
  if (!items.length) return null
  return (
    <View style={{ gap: 8 }}>
      <H2>Dikkat edin</H2>
      {items.slice(0, 4).map((u) => (
        <Pressable key={u.key} disabled={!u.to} onPress={() => router.push(u.to)}>
          <Card tone={u.level} style={{ flexDirection: 'row', gap: 12 }}>
            <u.icon size={26} color={u.level === 'danger' ? C.red700 : C.amber700} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>{u.title}</Text>
              <Text style={{ fontSize: 15, color: C.sub, marginTop: 2 }}>{u.text}</Text>
            </View>
            {u.to && <ChevronRight size={20} color={C.sub} />}
          </Card>
        </Pressable>
      ))}
    </View>
  )
}

const TONE = { forest: [C.forest50, C.forest800], sky: [C.sky50, C.sky800], amber: [C.amber50, C.amber800], rose: [C.rose50, C.rose800] }
function Tile({ icon: Icon, label, sub, onPress, tone = 'forest', badge }) {
  const [bg, fg] = TONE[tone]
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.tile, pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={[st.tileIcon, { backgroundColor: bg }]}>
        <Icon size={28} color={fg} strokeWidth={1.75} />
        {badge > 0 && <View style={st.badge}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{badge}</Text></View>}
      </View>
      <Text style={{ fontSize: 16, fontWeight: '700', color: C.text, marginTop: 8 }}>{label}</Text>
      {sub && <Text style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>{sub}</Text>}
    </Pressable>
  )
}

export default function Home() {
  const router = useRouter()
  const { user } = useAuth()
  const { unread, refresh: refreshChat } = useChat()
  const fields = useLoad(fieldsApi.list)
  const rx = useLoad(() => prescriptionsApi.list())
  const alerts = useLoad(alertsApi.active)
  const cal = useLoad(() => calendarApi.list(addDays(isoDay(), -14), addDays(isoDay(), 45)))
  const wx = useFieldWeather(fields.data)
  const list = fields.data ?? []

  const reloadAll = useCallback(() => { fields.reload(); rx.reload(); alerts.reload(); cal.reload(); refreshChat() }, [fields.reload, rx.reload, alerts.reload, cal.reload, refreshChat]) // eslint-disable-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { cal.reload() }, [cal.reload])) // eslint-disable-line react-hooks/exhaustive-deps

  const urgent = useMemo(() => buildUrgent({ fields: list, weather: wx.map, alerts: alerts.data ?? [], rx: rx.data ?? [], calendar: cal.data ?? [] }), [list, wx.map, alerts.data, rx.data, cal.data])
  const activeRx = (rx.data ?? []).filter((p) => p.status === 'Onaylandi' || p.status === 'KismenUygulandi')
  const upcoming = (cal.data ?? []).filter((e) => !e.done && e.date >= isoDay()).slice(0, 4)

  if (fields.loading && !fields.data) return <Screen><Spinner /></Screen>
  if (fields.error && !fields.data) return <Screen><ErrorBox error={fields.error} onRetry={fields.reload} /></Screen>

  return (
    <Screen refreshing={fields.loading} onRefresh={reloadAll}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: C.text, marginBottom: 12 }}>Merhaba {user?.firstName ?? user?.fullName?.split(' ')[0]}</Text>
      {user?.role === 'Engineer' && (
        <Card tone="warning" style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 15 }}>Bu sürüm çiftçi ekranlarıyla başlıyor. Mühendis ekranları (reçete yazma, harita) şimdilik web sitesinde.</Text>
        </Card>
      )}
      {!list.length ? (
        <Empty icon={Map} title="İlk arazinizi ekleyin" text="Araziniz eklenince hava durumu, uyarılar ve mühendis önerileri burada görünür. Arazi çizimi şimdilik web sitesinden yapılıyor." />
      ) : (
        <View style={{ gap: 18 }}>
          <Attention items={urgent} />
          <WeatherHero fields={list} weather={wx.map} loading={wx.loading} />

          <View>
            <H2 style={{ marginBottom: 8 }}>Ne yapmak istiyorsunuz?</H2>
            <View style={st.grid}>
              <Tile icon={ClipboardCheck} label="Yaptığım işi kaydet" sub="İlaç, gübre, sulama, hasat" onPress={() => router.push('/is-kaydet')} />
              <Tile icon={MessageCircle} label="Mühendisime yaz" sub="Soru sorun, bilgi verin" tone="sky" badge={unread} onPress={() => router.push('/mesajlar')} />
              <Tile icon={ClipboardList} label="Reçetelerim" sub="Mühendisin yazdıkları" tone="amber" badge={activeRx.length} onPress={() => router.push('/receteler')} />
              <Tile icon={CalendarDays} label="Takvim" sub="Hatırlatıcılar" tone="forest" onPress={() => router.push('/takvim')} />
              <Tile icon={Map} label="Arazilerim" sub="Tarlalarım, bahçelerim" onPress={() => router.push('/araziler')} />
              <Tile icon={CloudSun} label="Hava durumu" sub="7 gün, don ve yağmur" tone="sky" onPress={() => router.push('/hava')} />
            </View>
          </View>

          {activeRx.length > 0 && (
            <View style={{ gap: 8 }}>
              <H2>Yapmanız gerekenler</H2>
              {activeRx.slice(0, 3).map((p) => (
                <Pressable key={p.id} onPress={() => router.push('/receteler')}>
                  <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <ClipboardList size={24} color={C.amber700} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: '700' }}>{p.target || p.crop || `Reçete #${p.id}`}</Text>
                      <Text style={{ fontSize: 14, color: C.sub }}>{p.fieldName}{p.validUntil ? ` · son gün ${whenText(p.validUntil.slice(0, 10)).toLocaleLowerCase('tr-TR')}` : ''}</Text>
                    </View>
                    <ChevronRight size={20} color={C.muted} />
                  </Card>
                </Pressable>
              ))}
            </View>
          )}

          {upcoming.length > 0 && (
            <View style={{ gap: 8 }}>
              <H2>Yaklaşan işler</H2>
              <Card style={{ paddingVertical: 4 }}>
                {upcoming.map((e, i) => (
                  <Pressable key={e.key} onPress={() => router.push('/takvim')} style={[st.row, i > 0 && st.rowLine]}>
                    <View style={[st.dot, { backgroundColor: ACTIVITY[e.taskType]?.color ?? C.forest700 }]} />
                    <Text style={{ flex: 1, fontSize: 16 }} numberOfLines={2}>{e.title}</Text>
                    <Text style={{ fontSize: 14, color: C.sub, fontWeight: '600' }}>{whenText(e.date)}</Text>
                  </Pressable>
                ))}
              </Card>
            </View>
          )}

          <View style={{ gap: 8 }}>
            <H2>Arazilerim</H2>
            {list.slice(0, 4).map((f) => {
              const t = wx.map[f.id]?.forecast?.[0]
              return (
                <Pressable key={f.id} onPress={() => router.push(`/arazi/${f.id}`)}>
                  <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 17, fontWeight: '700' }}>{f.name}</Text>
                      <Text style={{ fontSize: 14, color: C.sub }}>{f.crop} · {fmtNum(f.areaDecare, 1)} dönüm{f.district ? ` · ${f.district}` : ''}</Text>
                    </View>
                    {t && <Badge label={`${r0(t.tempMax)}° / ${r0(t.tempMin)}°`} color={C.sky800} bg={C.sky50} />}
                    <Pressable onPress={() => router.push({ pathname: '/is-kaydet', params: { fieldId: f.id } })} style={st.smallBtn} hitSlop={6}>
                      <Plus size={18} color={C.forest800} /><Text style={{ color: C.forest800, fontWeight: '700' }}>İş</Text>
                    </Pressable>
                  </Card>
                </Pressable>
              )
            })}
          </View>
        </View>
      )}
    </Screen>
  )
}

const st = StyleSheet.create({
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  pillText: { fontSize: 14, fontWeight: '600', color: C.text },
  note: { marginTop: 12, backgroundColor: '#fff', borderRadius: 12, padding: 10, fontSize: 16, fontWeight: '600', color: C.text, borderWidth: 1, borderColor: C.sky100 },
  day: { flex: 1, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 12, paddingVertical: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48.8%', minHeight: 140, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 14 },
  tileIcon: { width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -6, right: -6, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: C.red600, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  dot: { width: 10, height: 10, borderRadius: 5 },
  smallBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 10, height: 40, borderRadius: 10, borderWidth: 1, borderColor: C.forest100, backgroundColor: C.forest50 },
})
