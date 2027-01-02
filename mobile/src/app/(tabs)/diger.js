// Diğer: hesabım, reçeteler, hava durumu, sunucu ayarı, web sitesi ve çıkış.
import { Alert, Linking, Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ChevronRight, ClipboardList, CloudSun, Globe, LogOut, Server, UserRound } from 'lucide-react-native'
import Constants from 'expo-constants'
import { useAuth } from '../../context/AuthContext'
import { Card, Screen } from '../../components/ui'
import { fmtPhone } from '../../lib/constants'
import { C } from '../../components/theme'

const WEB_URL = Constants.expoConfig?.extra?.webUrl || 'https://sonai-web.onrender.com'

function Row({ icon: Icon, label, sub, onPress, danger, first }) {
  return (
    <Pressable onPress={onPress} style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 }, !first && { borderTopWidth: 1, borderTopColor: C.line }]}>
      <Icon size={24} color={danger ? C.red700 : C.forest800} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 17, fontWeight: '600', color: danger ? C.red700 : C.text }}>{label}</Text>
        {sub && <Text style={{ fontSize: 14, color: C.sub }}>{sub}</Text>}
      </View>
      {!danger && <ChevronRight size={20} color={C.muted} />}
    </Pressable>
  )
}

export default function More() {
  const router = useRouter()
  const { user, config, logout } = useAuth()
  const confirmLogout = () => Alert.alert('Çıkış', 'Hesabınızdan çıkılsın mı?', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Çıkış yap', style: 'destructive', onPress: logout }])
  return (
    <Screen>
      <View style={{ gap: 16 }}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.forest50, alignItems: 'center', justifyContent: 'center' }}><UserRound size={30} color={C.forest800} /></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 19, fontWeight: '800' }}>{user?.fullName}</Text>
            <Text style={{ fontSize: 15, color: C.sub }}>{user?.role === 'Engineer' ? 'Ziraat mühendisi' : 'Çiftçi'}{user?.district ? ` · ${user.district}` : ''}</Text>
            {user?.phone && <Text style={{ fontSize: 15, color: C.sub }}>{fmtPhone(user.phone)}</Text>}
          </View>
        </Card>
        <Card style={{ paddingVertical: 0 }}>
          <Row first icon={ClipboardList} label="Reçetelerim" sub="Mühendisin yazdığı ilaç ve gübreler" onPress={() => router.push('/receteler')} />
          <Row icon={CloudSun} label="Hava durumu" sub="7 gün, don, yağmur, ilaçlama saatleri" onPress={() => router.push('/hava')} />
          <Row icon={Globe} label="Web sitesini aç" sub="Arazi çizimi, forum, destekler ve diğer her şey" onPress={() => Linking.openURL(WEB_URL)} />
        </Card>
        <Card style={{ paddingVertical: 0 }}>
          <Row first icon={Server} label="Sunucu ayarı" sub={config.mode === 'demo' ? 'İnternetsiz örnek mod' : config.apiUrl.replace(/^https?:\/\//, '')} onPress={() => router.push('/ayarlar')} />
          <Row icon={LogOut} label="Çıkış yap" danger onPress={confirmLogout} />
        </Card>
        <Text style={{ textAlign: 'center', color: C.muted, fontSize: 13 }}>SonAI {Constants.expoConfig?.version}</Text>
      </View>
    </Screen>
  )
}
