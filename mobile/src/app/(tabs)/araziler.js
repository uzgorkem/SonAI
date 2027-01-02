// Arazilerim: her arazi büyük bir kart; dokununca arazi sayfası açılır.
import { useCallback } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { ChevronRight, Map, Plus } from 'lucide-react-native'
import { fieldsApi } from '../../api/services'
import { Card, Empty, ErrorBox, Screen, Spinner, useLoad } from '../../components/ui'
import { C } from '../../components/theme'
import { fmtDate, fmtNum, IRRIGATION } from '../../lib/constants'

export default function Fields() {
  const router = useRouter()
  const fields = useLoad(fieldsApi.list)
  useFocusEffect(useCallback(() => { fields.reload() }, [fields.reload])) // eslint-disable-line react-hooks/exhaustive-deps
  const list = fields.data ?? []
  const total = list.reduce((a, f) => a + (f.areaDecare || 0), 0)
  return (
    <Screen refreshing={fields.loading && !!fields.data} onRefresh={fields.reload}>
      {fields.error && <ErrorBox error={fields.error} onRetry={fields.reload} />}
      {!fields.data && fields.loading ? <Spinner /> : !list.length ? (
        <Empty icon={Map} title="Henüz araziniz yok" text="Arazi sınırını haritada çizmek şimdilik web sitesinden yapılıyor. Eklediğiniz arazi burada hemen görünür." />
      ) : (
        <View style={{ gap: 10 }}>
          <Text style={{ fontSize: 15, color: C.sub }}>{list.length} arazi · toplam {fmtNum(total, 1)} dönüm</Text>
          {list.map((f) => (
            <Pressable key={f.id} onPress={() => router.push(`/arazi/${f.id}`)}>
              <Card style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ flex: 1, fontSize: 18, fontWeight: '700' }}>{f.name}</Text>
                  <ChevronRight size={22} color={C.muted} />
                </View>
                <Text style={{ fontSize: 16, color: C.text }}>{f.crop} · {fmtNum(f.areaDecare, 1)} dönüm</Text>
                <Text style={{ fontSize: 14, color: C.sub }}>
                  {[f.village, f.district, IRRIGATION[f.irrigationType]].filter(Boolean).join(' · ')}
                </Text>
                <Text style={{ fontSize: 14, color: C.muted }}>
                  {f.activityCount ? `${f.activityCount} kayıt · son iş ${fmtDate(f.lastActivityDate)}` : 'Henüz iş kaydı yok'}
                </Text>
                <Pressable onPress={() => router.push({ pathname: '/is-kaydet', params: { fieldId: f.id } })}
                  style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 46, borderRadius: 12, backgroundColor: C.forest50, borderWidth: 1, borderColor: C.forest100 }}>
                  <Plus size={20} color={C.forest800} /><Text style={{ fontSize: 16, fontWeight: '700', color: C.forest800 }}>Bu arazide iş kaydet</Text>
                </Pressable>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  )
}
