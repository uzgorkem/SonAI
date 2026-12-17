// Reçetelerim: mühendisin yazdığı reçeteler; ürün, doz, kalan miktar, son gün ve hasat bekleme süresi.
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ClipboardList } from 'lucide-react-native'
import { prescriptionsApi } from '../api/services'
import { Badge, Card, Choice, Empty, ErrorBox, Screen, Spinner, useLoad } from '../components/ui'
import { C } from '../components/theme'
import { fmtDate, fmtNum, RX_STATUS } from '../lib/constants'
import { whenText } from '../lib/dates'

const ACTIVE = ['Onaylandi', 'KismenUygulandi']
const TONE = { Onaylandi: [C.forest800, C.forest50], KismenUygulandi: [C.sky800, C.sky50], Tamamlandi: ['#fff', '#18181b'], SuresiDoldu: [C.amber800, C.amber50], IptalEdildi: [C.red700, C.red50], Taslak: [C.sub, C.zinc100] }

export default function Prescriptions() {
  const rx = useLoad(() => prescriptionsApi.list())
  const [tab, setTab] = useState('active')
  const [open, setOpen] = useState(null)
  const list = (rx.data ?? []).filter((p) => (tab === 'active' ? ACTIVE.includes(p.status) : !ACTIVE.includes(p.status)))
  return (
    <Screen refreshing={rx.loading && !!rx.data} onRefresh={rx.reload}>
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Choice style={{ flex: 1 }} active={tab === 'active'} label="Uygulanacak" onPress={() => setTab('active')} />
          <Choice style={{ flex: 1 }} active={tab === 'past'} label="Geçmiş" onPress={() => setTab('past')} />
        </View>
        {rx.error && <ErrorBox error={rx.error} onRetry={rx.reload} />}
        {!rx.data && rx.loading ? <Spinner /> : !list.length ? (
          <Empty icon={ClipboardList} title={tab === 'active' ? 'Uygulanacak reçete yok' : 'Geçmiş reçete yok'} text="Mühendisiniz reçete yazınca burada görünür." />
        ) : list.map((p) => {
          const [fg, bg] = TONE[p.status] ?? TONE.Taslak
          const expanded = open === p.id
          return (
            <Pressable key={p.id} onPress={() => setOpen(expanded ? null : p.id)}>
              <Card style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 17, fontWeight: '800' }}>{p.target || p.crop || `Reçete #${p.id}`}</Text>
                  <Badge label={RX_STATUS[p.status]?.label ?? p.status} color={fg} bg={bg} />
                </View>
                <Text style={{ fontSize: 15, color: C.sub }}>{p.fieldName} · {fmtNum(p.areaDecare, 1)} dönüm{p.remainingAreaDecare > 0 && p.remainingAreaDecare < p.areaDecare ? ` (${fmtNum(p.remainingAreaDecare, 1)} dönüm kaldı)` : ''}</Text>
                {p.validUntil && ACTIVE.includes(p.status) && <Text style={{ fontSize: 15, fontWeight: '700', color: C.amber800 }}>Son gün: {fmtDate(p.validUntil)} ({whenText(p.validUntil.slice(0, 10)).toLocaleLowerCase('tr-TR')})</Text>}
                {(p.items ?? []).map((i) => (
                  <View key={i.id} style={{ backgroundColor: C.zinc100, borderRadius: 10, padding: 10 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700' }}>{i.productName}</Text>
                    <Text style={{ fontSize: 15, color: C.text }}>Dönüme {fmtNum(i.dosePerDecare, 2)} {i.unit} · toplam {fmtNum(i.totalQuantity, 2)} {i.unit}</Text>
                    {expanded && i.activeIngredient && <Text style={{ fontSize: 14, color: C.sub }}>Etken madde: {i.activeIngredient}</Text>}
                    {expanded && i.phiDays != null && <Text style={{ fontSize: 14, color: C.sub }}>Hasat bekleme süresi: {i.phiDays} gün</Text>}
                  </View>
                ))}
                {p.safeHarvestDate && <Text style={{ fontSize: 14, color: C.red700 }}>Bu tarihten önce hasat etmeyin: {fmtDate(p.safeHarvestDate)}</Text>}
                {expanded && p.note ? <Text style={{ fontSize: 15 }}>Mühendis notu: {p.note}</Text> : null}
                {expanded && <Text style={{ fontSize: 14, color: C.sub }}>Yazan: {p.approvedByName || p.createdByName}</Text>}
                {expanded && ACTIVE.includes(p.status) && <Text style={{ fontSize: 14, color: C.muted }}>Uygulamayı bildirmek (GPS ve fotoğrafla) şimdilik web sitesinden yapılıyor.</Text>}
              </Card>
            </Pressable>
          )
        })}
      </View>
    </Screen>
  )
}
