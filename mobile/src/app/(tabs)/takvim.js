// Takvim: hatırlatıcılar, reçete son günleri, destek/hibe ve sigorta tarihleri tek listede, güne göre gruplu.
import { useCallback, useMemo, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Check, ClipboardList, HandCoins, Landmark, Plus, ShieldCheck, Sprout, Trash2 } from 'lucide-react-native'
import { calendarApi } from '../../api/services'
import { Button, Card, Choice, Empty, ErrorBox, Screen, Spinner, useLoad, useToast } from '../../components/ui'
import { C } from '../../components/theme'
import { ACTIVITY, fmtDate } from '../../lib/constants'
import { addDays, isoDay, whenText } from '../../lib/dates'

const KIND = {
  Gorev: { label: 'İş', icon: Sprout, color: C.forest700 },
  Recete: { label: 'Reçete', icon: ClipboardList, color: '#d97706' },
  Destek: { label: 'Destek', icon: Landmark, color: C.sky700 },
  Hibe: { label: 'Hibe', icon: HandCoins, color: '#6d28d9' },
  Sigorta: { label: 'Sigorta', icon: ShieldCheck, color: '#be123c' },
  Police: { label: 'Poliçe', icon: ShieldCheck, color: '#be123c' },
}
const FILTERS = [['all', 'Hepsi'], ['Gorev', 'İşlerim'], ['Recete', 'Reçete'], ['other', 'Destek, sigorta']]

export default function CalendarScreen() {
  const router = useRouter()
  const toast = useToast()
  const [filter, setFilter] = useState('all')
  const cal = useLoad(() => calendarApi.list(addDays(isoDay(), -30), addDays(isoDay(), 180)))
  useFocusEffect(useCallback(() => { cal.reload() }, [cal.reload])) // eslint-disable-line react-hooks/exhaustive-deps
  const today = isoDay()

  const events = useMemo(() => (cal.data ?? []).filter((e) => filter === 'all' || (filter === 'other' ? !['Gorev', 'Recete'].includes(e.kind) : e.kind === filter)), [cal.data, filter])
  // Geçmişte kalan, yapılmış ya da iş olmayan kayıtlar listeyi şişirmesin.
  const late = events.filter((e) => e.kind === 'Gorev' && !e.done && e.date < today)
  const coming = events.filter((e) => e.date >= today)
  const groups = useMemo(() => {
    const g = []
    coming.forEach((e) => { const last = g.at(-1); if (last && last.date === e.date) last.items.push(e); else g.push({ date: e.date, items: [e] }) })
    return g
  }, [coming])

  const toggle = async (e) => {
    try {
      const r = e.done ? await calendarApi.undone(e.reminderId) : await calendarApi.done(e.reminderId, !!e.fieldId)
      toast(r.message); cal.reload()
    } catch (x) { toast(x.message, 'error') }
  }
  const remove = (e) => Alert.alert('Hatırlatıcıyı sil', `"${e.title}" silinsin mi?`, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: async () => { try { const r = await calendarApi.remove(e.reminderId); toast(r.message); cal.reload() } catch (x) { toast(x.message, 'error') } } },
  ])

  const Row = ({ e }) => {
    const k = KIND[e.kind] ?? KIND.Gorev
    const color = e.kind === 'Gorev' ? (ACTIVITY[e.taskType]?.color ?? k.color) : k.color
    const Icon = k.icon
    return (
      <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, opacity: e.done ? 0.55 : 1 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: color + '1f', alignItems: 'center', justifyContent: 'center' }}><Icon size={22} color={color} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', textDecorationLine: e.done ? 'line-through' : 'none' }}>{e.title}</Text>
          <Text style={{ fontSize: 14, color: C.sub }}>
            {e.kind === 'Gorev' ? (ACTIVITY[e.taskType]?.label ?? 'İş') : k.label}{e.fieldName ? ` · ${e.fieldName}` : ''}
          </Text>
          {e.text ? <Text style={{ fontSize: 14, color: e.level === 'danger' && !e.done ? C.red700 : C.sub }}>{e.text}</Text> : null}
          {e.kind === 'Gorev' && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              <Pressable onPress={() => toggle(e)} style={[pill, !e.done && { backgroundColor: C.forest800, borderColor: C.forest800 }]}>
                <Check size={16} color={e.done ? C.text : '#fff'} /><Text style={{ fontWeight: '700', color: e.done ? C.text : '#fff' }}>{e.done ? 'Geri al' : 'Yaptım'}</Text>
              </Pressable>
              <Pressable onPress={() => remove(e)} style={pill} accessibilityLabel="Sil"><Trash2 size={16} color={C.red700} /></Pressable>
            </View>
          )}
        </View>
      </View>
    )
  }

  return (
    <Screen refreshing={cal.loading && !!cal.data} onRefresh={cal.reload}>
      <View style={{ gap: 14 }}>
        <Button big icon={Plus} title="Hatırlatıcı ekle" onPress={() => router.push('/hatirlatici')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {FILTERS.map(([k, l]) => <Choice key={k} active={filter === k} label={l} onPress={() => setFilter(k)} style={{ minHeight: 40 }} />)}
        </View>
        {cal.error && <ErrorBox error={cal.error} onRetry={cal.reload} />}
        {!cal.data && cal.loading ? <Spinner /> : (
          <>
            {late.length > 0 && (
              <Card tone="danger" style={{ paddingVertical: 4 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.red700, paddingTop: 10 }}>Tarihi geçen işler ({late.length})</Text>
                {late.map((e) => <Row key={e.key} e={e} />)}
              </Card>
            )}
            {!groups.length && !late.length ? (
              <Empty icon={Sprout} title="Yaklaşan bir şey yok" text="Ekim, gübre, ilaç, sulama ve hasat için hatırlatıcı ekleyin; günü gelince burada görünür." />
            ) : groups.map((g) => (
              <View key={g.date}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: g.date === today ? C.forest800 : C.sub, marginBottom: 6 }}>
                  {whenText(g.date)} · {fmtDate(g.date)}
                </Text>
                <Card style={{ paddingVertical: 0 }}>
                  {g.items.map((e, i) => <View key={e.key} style={i > 0 ? { borderTopWidth: 1, borderTopColor: C.line } : null}><Row e={e} /></View>)}
                </Card>
              </View>
            ))}
          </>
        )}
      </View>
    </Screen>
  )
}
const pill = { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff' }
