// Yaptığım işi kaydet / düzenle: arazi → ne yaptınız → ürün ve miktar → ne zaman → not ve fotoğraf.
import { useMemo, useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { Camera, ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react-native'
import { fieldsApi, productsApi, uploadApi } from '../api/services'
import { fileUrl } from '../api/client'
import { Button, Card, Choice, Input, Screen, Spinner, useLoad, useToast } from '../components/ui'
import { C } from '../components/theme'
import { ACTIVITY } from '../lib/constants'
import { addDays, isoDay } from '../lib/dates'

const PRODUCT_TYPE_FOR = { Ilaclama: 'Ilac', Gubreleme: 'Gubre', Ekim: 'Tohum' }
const UNITS = ['kg', 'litre', 'ml', 'g', 'adet', 'kg/dekar', 'litre/dekar', 'ml/dekar']

const Step = ({ n, title, hint, children }) => (
  <View style={{ gap: 8 }}>
    <Text style={{ fontSize: 17, fontWeight: '800', color: C.text }}>{n}. {title}{hint ? <Text style={{ fontSize: 14, fontWeight: '400', color: C.sub }}>  {hint}</Text> : null}</Text>
    {children}
  </View>
)
const Grid = ({ children }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
const half = { width: '48.6%' }

function dateLabel(iso) {
  if (iso === isoDay()) return 'Bugün'
  if (iso === addDays(isoDay(), -1)) return 'Dün'
  return new Date(iso + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })
}

export default function LogActivity() {
  const params = useLocalSearchParams()
  const router = useRouter()
  const toast = useToast()
  const editId = params.activityId ? +params.activityId : null
  const fields = useLoad(fieldsApi.list)
  const existing = useLoad(() => (editId ? fieldsApi.activities(params.fieldId).then((l) => l.find((x) => x.id === editId) ?? null) : Promise.resolve(null)), [editId])
  if (fields.loading || existing.loading) return <Screen><Spinner /></Screen>
  return <Form fields={fields.data ?? []} presetField={params.fieldId ? +params.fieldId : null} initial={existing.data} editId={editId}
    onDone={(msg) => { toast(msg); router.back() }} onError={(m) => toast(m, 'error')} />
}

function Form({ fields, presetField, initial, editId, onDone, onError }) {
  // Çiftçinin kendi arazileri (API yalnızca bunları döner).
  const mine = fields
  const [fieldId, setFieldId] = useState(presetField ?? (mine.length === 1 ? mine[0].id : null))
  const [a, setA] = useState(() => ({
    type: initial?.type ?? null, date: initial?.date ?? isoDay(), product: initial?.product ?? '',
    quantity: initial?.quantity != null ? String(initial.quantity).replace('.', ',') : '', unit: initial?.unit ?? '',
    note: initial?.note ?? '', photoUrl: initial?.photoUrl ?? null, dose: initial?.dose ?? null,
  }))
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const set = (k, v) => setA((x) => ({ ...x, [k]: v }))
  const ptype = PRODUCT_TYPE_FOR[a.type]
  const catalog = useLoad(() => (ptype ? productsApi.list(ptype) : Promise.resolve([])), [ptype])
  const matches = useMemo(() => {
    const q = a.product.trim().toLocaleLowerCase('tr-TR')
    const list = catalog.data ?? []
    return (q ? list.filter((p) => p.name.toLocaleLowerCase('tr-TR').includes(q) && p.name !== a.product) : list).slice(0, 8)
  }, [catalog.data, a.product])

  const qty = a.quantity.trim() ? Number(a.quantity.replace(',', '.')) : null
  const qtyBad = qty != null && !(qty > 0)
  const ready = fieldId && a.type && a.date && !qtyBad && (qty == null || a.unit)
  const future = a.date > isoDay()

  const pickPhoto = async (camera) => {
    try {
      const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) { onError(camera ? 'Kamera izni verilmedi.' : 'Galeri izni verilmedi.'); return }
      const opts = { mediaTypes: ['images'], quality: 0.6, allowsEditing: false }
      const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts)
      if (r.canceled) return
      const asset = r.assets[0]
      setUploading(true)
      const url = await uploadApi.photo({ uri: asset.uri, name: asset.fileName || 'foto.jpg', type: asset.mimeType || 'image/jpeg' })
      set('photoUrl', url)
    } catch (e) { onError(e.message || 'Fotoğraf eklenemedi.') } finally { setUploading(false) }
  }

  const save = async () => {
    if (!ready) return
    setSaving(true)
    const dto = { type: a.type, date: a.date, product: a.product.trim() || null, quantity: qty, unit: qty != null ? a.unit : null, dose: a.dose || null, note: a.note.trim() || null, photoUrl: a.photoUrl }
    try {
      const r = editId ? await fieldsApi.updateActivity(editId, dto) : await fieldsApi.addActivity(fieldId, dto)
      onDone(r.message || 'Kaydedildi.')
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  let n = 0
  return (
    <Screen>
      <Card style={{ gap: 22 }}>
        {!presetField && mine.length > 1 && (
          <Step n={++n} title="Hangi arazi?">
            <Grid>{mine.map((f) => <Choice key={f.id} style={half} active={fieldId === f.id} label={f.name} onPress={() => setFieldId(f.id)} />)}</Grid>
          </Step>
        )}
        {presetField && <Text style={{ fontSize: 16, color: C.sub }}>Arazi: <Text style={{ fontWeight: '700', color: C.text }}>{fields.find((f) => f.id === presetField)?.name}</Text></Text>}

        <Step n={++n} title="Ne yaptınız?">
          <Grid>{Object.entries(ACTIVITY).map(([k, v]) => <Choice key={k} style={half} active={a.type === k} label={v.label} onPress={() => set('type', k)} />)}</Grid>
        </Step>

        {a.type && (
          <Step n={++n} title={ptype ? 'Hangi ürün, ne kadar?' : 'Ne kadar?'} hint="(isterseniz)">
            {ptype && (
              <>
                <Input value={a.product} onChangeText={(v) => set('product', v)} placeholder={ptype === 'Ilac' ? 'İlacın adı' : ptype === 'Gubre' ? 'Gübrenin adı' : 'Tohumun adı'} />
                {matches.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {matches.map((p) => (
                      <Pressable key={p.id} onPress={() => set('product', p.name)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: C.forest50, borderWidth: 1, borderColor: C.forest100 }}>
                        <Text style={{ color: C.forest900, fontWeight: '600' }}>{p.name}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </>
            )}
            <Input value={a.quantity} onChangeText={(v) => set('quantity', v)} keyboardType="decimal-pad" placeholder="Miktar (ör. 20)"
              hint={qtyBad ? 'Miktar 0’dan büyük olmalı.' : undefined} />
            {a.quantity.trim() !== '' && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {UNITS.map((u) => <Choice key={u} active={a.unit === u} label={u} onPress={() => set('unit', u)} style={{ minHeight: 42 }} />)}
              </View>
            )}
          </Step>
        )}

        <Step n={++n} title="Ne zaman?">
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Choice style={{ flex: 1 }} active={a.date === isoDay()} label="Bugün" onPress={() => set('date', isoDay())} />
            <Choice style={{ flex: 1 }} active={a.date === addDays(isoDay(), -1)} label="Dün" onPress={() => set('date', addDays(isoDay(), -1))} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={() => set('date', addDays(a.date, -1))} style={stepBtn} accessibilityLabel="Bir gün önce"><ChevronLeft size={24} color={C.text} /></Pressable>
            <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700' }}>{dateLabel(a.date)}</Text>
            <Pressable onPress={() => set('date', addDays(a.date, 1))} style={stepBtn} accessibilityLabel="Bir gün sonra"><ChevronRight size={24} color={C.text} /></Pressable>
          </View>
          {future && <Text style={{ color: C.amber800, fontSize: 14 }}>İleri bir tarih seçtiniz. Yapılacak işler için Takvim'e hatırlatıcı ekleyebilirsiniz.</Text>}
        </Step>

        <Step n={++n} title="Not ve fotoğraf" hint="(isterseniz)">
          <Input multiline value={a.note} onChangeText={(v) => set('note', v)} placeholder="Örn. Sabah erken attım, rüzgar yoktu." />
          {a.photoUrl ? (
            <View>
              <Image source={{ uri: fileUrl(a.photoUrl) }} style={{ width: '100%', height: 200, borderRadius: 12, backgroundColor: C.zinc100 }} />
              <Pressable onPress={() => set('photoUrl', null)} style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,.6)', borderRadius: 20, padding: 6 }} accessibilityLabel="Fotoğrafı kaldır"><X size={20} color="#fff" /></Pressable>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button style={{ flex: 1 }} variant="secondary" icon={Camera} title="Fotoğraf çek" loading={uploading} onPress={() => pickPhoto(true)} />
              <Button style={{ flex: 1 }} variant="secondary" icon={ImagePlus} title="Galeriden" disabled={uploading} onPress={() => pickPhoto(false)} />
            </View>
          )}
        </Step>

        <Button big title={editId ? 'Değişiklikleri kaydet' : 'Kaydet'} loading={saving} disabled={!ready || uploading} onPress={save} />
        {!ready && <Text style={{ textAlign: 'center', color: C.muted }}>{!fieldId ? 'Önce araziyi seçin.' : !a.type ? 'Ne yaptığınızı seçin.' : qty != null && !a.unit ? 'Miktarın birimini seçin.' : ''}</Text>}
      </Card>
    </Screen>
  )
}
const stepBtn = { width: 50, height: 50, borderRadius: 12, borderWidth: 1, borderColor: C.zinc300, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }
