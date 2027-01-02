// Arazi sayfası: özet, bugünkü hava ve uyarılar, iş geçmişi (düzenle/sil), mühendis notları.
import { useCallback, useLayoutEffect } from 'react'
import { Alert, Image, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router'
import { CheckCircle2, Eye, Pencil, Plus, Trash2 } from 'lucide-react-native'
import { fieldsApi, weatherApi } from '../../api/services'
import { fileUrl } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { Badge, Button, Card, ErrorBox, H2, Screen, Spinner, useLoad, useToast } from '../../components/ui'
import { C } from '../../components/theme'
import { ACTIVITY, IRRIGATION, fmtAmount, fmtDate, fmtNum } from '../../lib/constants'
import { dayLook, r0, todayNotes } from '../../lib/weather'

export default function FieldDetail() {
  const { id } = useLocalSearchParams()
  const nav = useNavigation()
  const router = useRouter()
  const toast = useToast()
  const { user } = useAuth()
  const field = useLoad(() => fieldsApi.get(id), [id])
  const acts = useLoad(() => fieldsApi.activities(id), [id])
  const wx = useLoad(() => weatherApi.byField(id).catch(() => null), [id])
  useFocusEffect(useCallback(() => { acts.reload() }, [acts.reload])) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (field.data) nav.setOptions({ title: field.data.name }) }, [field.data, nav])

  const f = field.data
  const remove = (a) => Alert.alert('Kaydı sil', `${ACTIVITY[a.type]?.label ?? a.type} (${fmtDate(a.date)}) silinsin mi?`, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: async () => { try { const r = await fieldsApi.removeActivity(a.id); toast(r.message || 'Silindi.'); acts.reload() } catch (e) { toast(e.message, 'error') } } },
  ])
  if (field.error) return <Screen><ErrorBox error={field.error} onRetry={field.reload} /></Screen>
  if (!f) return <Screen><Spinner /></Screen>
  const today = wx.data?.forecast?.[0]
  const look = dayLook(today)
  const warnings = (wx.data?.warnings ?? []).filter((w) => w.level !== 'ok')

  return (
    <Screen refreshing={acts.loading && !!acts.data} onRefresh={() => { field.reload(); acts.reload(); wx.reload() }}>
      <View style={{ gap: 16 }}>
        <Card style={{ gap: 4 }}>
          <Text style={{ fontSize: 18, fontWeight: '700' }}>{f.crop}</Text>
          <Text style={{ fontSize: 16, color: C.sub }}>{fmtNum(f.areaDecare, 1)} dönüm{f.irrigationType ? ` · ${IRRIGATION[f.irrigationType] ?? f.irrigationType}` : ''}</Text>
          <Text style={{ fontSize: 15, color: C.sub }}>{[f.village, f.district, f.city].filter(Boolean).join(', ')}</Text>
          {f.note ? <Text style={{ fontSize: 15, color: C.text, marginTop: 6 }}>{f.note}</Text> : null}
        </Card>

        {today && (
          <Pressable onPress={() => router.push({ pathname: '/hava', params: { fieldId: f.id } })}>
            <Card tone="sky" style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <look.icon size={40} color={C.sky700} />
                <Text style={{ fontSize: 30, fontWeight: '700' }}>{r0(today.tempMax)}°</Text>
                <Text style={{ fontSize: 16, color: C.sub, flex: 1 }}>{look.text} · gece {r0(today.tempMin)}°</Text>
              </View>
              {todayNotes(wx.data).map((n) => <Text key={n} style={{ fontSize: 15, fontWeight: '600' }}>{n}</Text>)}
              {warnings.slice(0, 2).map((w) => <Text key={w.type} style={{ fontSize: 15, color: w.level === 'danger' ? C.red700 : C.amber800 }}>• {w.title}: {w.message}</Text>)}
            </Card>
          </Pressable>
        )}

        {f.userId === user?.id && <Button big icon={Plus} title="Yeni iş kaydet" onPress={() => router.push({ pathname: '/is-kaydet', params: { fieldId: f.id } })} />}

        <View style={{ gap: 8 }}>
          <H2>Yapılan işler</H2>
          {acts.loading && !acts.data ? <Spinner /> : !(acts.data ?? []).length ? (
            <Card><Text style={{ fontSize: 16, color: C.sub }}>Bu arazide henüz kayıt yok. İlk işinizi yukarıdaki düğmeyle kaydedin.</Text></Card>
          ) : acts.data.map((a) => (
            <Card key={a.id} style={{ gap: 6, borderLeftWidth: 5, borderLeftColor: ACTIVITY[a.type]?.color ?? C.forest700 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ flex: 1, fontSize: 17, fontWeight: '700' }}>{ACTIVITY[a.type]?.label ?? a.type}</Text>
                <Text style={{ fontSize: 14, color: C.sub }}>{fmtDate(a.date)}</Text>
              </View>
              {(a.product || a.quantity != null || a.dose) && <Text style={{ fontSize: 15 }}>{[a.product, fmtAmount(a)].filter(Boolean).join(' · ')}</Text>}
              {a.note ? <Text style={{ fontSize: 15, color: C.sub }}>{a.note}</Text> : null}
              {a.photoUrl ? <Image source={{ uri: fileUrl(a.photoUrl) }} style={{ width: '100%', height: 180, borderRadius: 10, backgroundColor: C.zinc100 }} resizeMode="cover" /> : null}
              {a.reviewStatus && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {a.reviewStatus === 'Onaylandi' ? <CheckCircle2 size={18} color={C.forest800} /> : <Eye size={18} color={C.sky800} />}
                  <Badge label={a.reviewStatus === 'Onaylandi' ? 'Mühendis onayladı' : 'Mühendis gördü'} color={a.reviewStatus === 'Onaylandi' ? C.forest800 : C.sky800} bg={a.reviewStatus === 'Onaylandi' ? C.forest50 : C.sky50} />
                </View>
              )}
              {a.engineerNote ? <Text style={{ fontSize: 15, color: C.forest900, backgroundColor: C.forest50, padding: 8, borderRadius: 8 }}>Mühendis notu: {a.engineerNote}</Text> : null}
              {f.userId === user?.id && (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  <Pressable onPress={() => router.push({ pathname: '/is-kaydet', params: { fieldId: f.id, activityId: a.id } })} style={btn}>
                    <Pencil size={16} color={C.text} /><Text style={{ fontWeight: '600' }}>Düzenle</Text>
                  </Pressable>
                  <Pressable onPress={() => remove(a)} style={btn}>
                    <Trash2 size={16} color={C.red700} /><Text style={{ fontWeight: '600', color: C.red700 }}>Sil</Text>
                  </Pressable>
                </View>
              )}
            </Card>
          ))}
        </View>
      </View>
    </Screen>
  )
}
const btn = { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff' }
