// Takvime hatırlatıcı ekleme: ne yapılacak, hangi arazi, hangi gün, kaç gün önce hatırlatılsın.
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ChevronLeft, ChevronRight } from 'lucide-react-native'
import { calendarApi, fieldsApi } from '../api/services'
import { Button, Card, Choice, Input, Screen, useLoad, useToast } from '../components/ui'
import { C } from '../components/theme'
import { ACTIVITY } from '../lib/constants'
import { addDays, isoDay, whenText } from '../lib/dates'

const TASK_TYPES = ['Ekim', 'Gubreleme', 'Ilaclama', 'Sulama', 'ToprakIsleme', 'Capalama', 'Budama', 'Hasat', 'Diger']
const REMIND = [[0, 'Sadece o gün'], [1, '1 gün önce'], [3, '3 gün önce'], [7, '1 hafta önce']]
const QUICK = [[1, 'Yarın'], [3, '3 gün sonra'], [7, '1 hafta sonra'], [30, '1 ay sonra']]
const half = { width: '48.6%' }

export default function AddReminder() {
  const router = useRouter()
  const toast = useToast()
  const fields = useLoad(fieldsApi.list)
  const [f, setF] = useState({ type: null, fieldId: null, date: addDays(isoDay(), 1), remindDaysBefore: 1, title: '', note: '' })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const save = async () => {
    setSaving(true)
    try {
      const r = await calendarApi.add({ ...f, title: f.title.trim() || null, note: f.note.trim() || null })
      toast(r.message || 'Hatırlatıcı eklendi.'); router.back()
    } catch (e) { toast(e.message, 'error') } finally { setSaving(false) }
  }
  return (
    <Screen>
      <Card style={{ gap: 20 }}>
        <View style={{ gap: 8 }}>
          <Text style={lbl}>Ne yapılacak?</Text>
          <View style={grid}>{TASK_TYPES.map((t) => <Choice key={t} style={half} active={f.type === t} label={ACTIVITY[t].label} onPress={() => set('type', t)} />)}</View>
        </View>
        {(fields.data ?? []).length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={lbl}>Hangi arazi? <Text style={{ fontWeight: '400', color: C.sub, fontSize: 14 }}>(isterseniz)</Text></Text>
            <View style={grid}>
              <Choice style={half} active={!f.fieldId} label="Genel" onPress={() => set('fieldId', null)} />
              {fields.data.map((x) => <Choice key={x.id} style={half} active={f.fieldId === x.id} label={x.name} onPress={() => set('fieldId', x.id)} />)}
            </View>
          </View>
        )}
        <View style={{ gap: 8 }}>
          <Text style={lbl}>Hangi gün?</Text>
          <View style={grid}>{QUICK.map(([n, l]) => <Choice key={n} style={half} active={f.date === addDays(isoDay(), n)} label={l} onPress={() => set('date', addDays(isoDay(), n))} />)}</View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={() => set('date', addDays(f.date, -1))} style={stepBtn}><ChevronLeft size={24} color={C.text} /></Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700' }}>{new Date(f.date + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}</Text>
              <Text style={{ fontSize: 14, color: C.sub }}>{whenText(f.date)}</Text>
            </View>
            <Pressable onPress={() => set('date', addDays(f.date, 1))} style={stepBtn}><ChevronRight size={24} color={C.text} /></Pressable>
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Text style={lbl}>Ne zaman hatırlatalım?</Text>
          <View style={grid}>{REMIND.map(([n, l]) => <Choice key={n} style={half} active={f.remindDaysBefore === n} label={l} onPress={() => set('remindDaysBefore', n)} />)}</View>
        </View>
        <Input label="Başlık (isterseniz)" value={f.title} onChangeText={(v) => set('title', v)} placeholder={f.type ? ACTIVITY[f.type].label : 'Örn. Buğday ekimi'} />
        <Input label="Not (isterseniz)" multiline value={f.note} onChangeText={(v) => set('note', v)} />
        <Button big title="Ekle" loading={saving} disabled={!f.type || f.date < isoDay()} onPress={save} />
      </Card>
    </Screen>
  )
}
const lbl = { fontSize: 17, fontWeight: '800', color: C.text }
const grid = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }
const stepBtn = { width: 50, height: 50, borderRadius: 12, borderWidth: 1, borderColor: C.zinc300, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }
