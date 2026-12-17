// Hava durumu: arazi seçilir; bugün, uyarılar ve 7 günlük tahmin büyük ve sade.
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { CloudRain, Droplets, Wind } from 'lucide-react-native'
import { fieldsApi, weatherApi } from '../api/services'
import { Card, Empty, ErrorBox, Screen, Spinner, useLoad } from '../components/ui'
import { C } from '../components/theme'
import { dayLook, r0, todayNotes } from '../lib/weather'

export default function Weather() {
  const params = useLocalSearchParams()
  const fields = useLoad(fieldsApi.list)
  const [sel, setSel] = useState(params.fieldId ? +params.fieldId : null)
  const fid = sel ?? fields.data?.[0]?.id
  const wx = useLoad(() => (fid ? weatherApi.byField(fid) : Promise.resolve(null)), [fid])
  if (!fields.data && fields.loading) return <Screen><Spinner /></Screen>
  if (!fields.data?.length) return <Screen><Empty icon={CloudRain} title="Arazi yok" text="Hava durumu arazinizin konumuna göre gösterilir." /></Screen>
  const w = wx.data
  return (
    <Screen refreshing={wx.loading && !!wx.data} onRefresh={wx.reload}>
      <View style={{ gap: 14 }}>
        {fields.data.length > 1 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {fields.data.map((f) => (
              <Pressable key={f.id} onPress={() => setSel(f.id)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: fid === f.id ? C.sky800 : C.line, backgroundColor: fid === f.id ? C.sky800 : '#fff' }}>
                <Text style={{ fontWeight: '600', color: fid === f.id ? '#fff' : C.text }}>{f.name}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {wx.error && <ErrorBox error={wx.error} onRetry={wx.reload} />}
        {!w ? <Spinner /> : (
          <>
            {(() => {
              const t = w.forecast[0], L = dayLook(t)
              return (
                <Card tone="sky" style={{ gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <L.icon size={56} color={C.sky700} strokeWidth={1.5} />
                    <View>
                      <Text style={{ fontSize: 44, fontWeight: '700' }}>{r0(t.tempMax)}°</Text>
                      <Text style={{ fontSize: 16, color: C.sub }}>{L.text} · gece {r0(t.tempMin)}°</Text>
                    </View>
                  </View>
                  {todayNotes(w).map((n) => <Text key={n} style={{ fontSize: 16, fontWeight: '600' }}>{n}</Text>)}
                </Card>
              )
            })()}
            {w.warnings.map((x) => (
              <Card key={x.type} tone={x.level === 'danger' ? 'danger' : x.level === 'ok' ? 'forest' : 'warning'}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: x.level === 'danger' ? C.red700 : x.level === 'ok' ? C.forest800 : C.amber800 }}>{x.title}</Text>
                <Text style={{ fontSize: 15, color: C.text, marginTop: 2 }}>{x.message}</Text>
              </Card>
            ))}
            <Card style={{ paddingVertical: 0 }}>
              {w.forecast.map((d, i) => {
                const L = dayLook(d)
                return (
                  <View key={d.date} style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
                    <Text style={{ width: 84, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>{i === 0 ? 'Bugün' : new Date(d.date).toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric' })}</Text>
                    <L.icon size={24} color={C.sky700} />
                    <View style={{ flex: 1, flexDirection: 'row', gap: 10 }}>
                      {d.precipitation > 0 && <View style={row}><Droplets size={14} color={C.sky800} /><Text style={{ fontSize: 13, color: C.sky800 }}>{d.precipitation} mm</Text></View>}
                      <View style={row}><Wind size={14} color={C.sub} /><Text style={{ fontSize: 13, color: C.sub }}>{r0(d.windMax)} km/sa</Text></View>
                    </View>
                    <Text style={{ fontSize: 16, fontWeight: '700' }}>{r0(d.tempMax)}°</Text>
                    <Text style={{ fontSize: 16, color: d.tempMin <= 0 ? C.sky700 : C.muted, width: 36, textAlign: 'right' }}>{r0(d.tempMin)}°</Text>
                  </View>
                )
              })}
            </Card>
            <Text style={{ fontSize: 13, color: C.muted, textAlign: 'center' }}>Kaynak: {w.source}</Text>
          </>
        )}
      </View>
    </Screen>
  )
}
const row = { flexDirection: 'row', alignItems: 'center', gap: 3 }
