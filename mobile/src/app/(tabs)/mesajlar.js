// Mesajlar: mühendislerle sohbetler. Sohbeti olmayan bağlı mühendis için "Yaz" düğmesi.
import { useCallback } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { ChevronRight, MessageCircle, UserRound } from 'lucide-react-native'
import { chatApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { useChat } from '../../context/ChatContext'
import { Card, Empty, ErrorBox, H2, Screen, Spinner, useLoad, useToast } from '../../components/ui'
import { C } from '../../components/theme'

const when = (iso) => {
  const d = new Date(iso), now = new Date()
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
}

export default function Conversations() {
  const router = useRouter()
  const toast = useToast()
  const { isEngineer } = useAuth()
  const { refresh } = useChat()
  const convs = useLoad(chatApi.conversations)
  const contacts = useLoad(chatApi.contacts)
  useFocusEffect(useCallback(() => { convs.reload(); contacts.reload(); refresh() }, [convs.reload, contacts.reload, refresh])) // eslint-disable-line react-hooks/exhaustive-deps

  const open = async (userId) => {
    try { const c = await chatApi.open(userId); router.push(`/sohbet/${c.id}`) } catch (e) { toast(e.message, 'error') }
  }
  const list = (convs.data ?? []).filter((c) => c.lastMessagePreview)
  const others = (contacts.data ?? []).filter((c) => !list.some((x) => x.otherUserId === c.userId))

  return (
    <Screen refreshing={convs.loading && !!convs.data} onRefresh={() => { convs.reload(); contacts.reload(); refresh() }}>
      {convs.error && <ErrorBox error={convs.error} onRetry={convs.reload} />}
      {!convs.data && convs.loading ? <Spinner /> : (
        <View style={{ gap: 18 }}>
          {list.length === 0 ? (
            <Empty icon={MessageCircle} title="Henüz mesajınız yok" text={isEngineer ? 'Bağlı çiftçilerinizle buradan yazışırsınız.' : 'Mühendisinize soru sorun, tarlanızı anlatın. Aşağıdan bir mühendis seçin.'} />
          ) : (
            <Card style={{ paddingVertical: 0 }}>
              {list.map((c, i) => (
                <Pressable key={c.id} onPress={() => router.push(`/sohbet/${c.id}`)} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
                  <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.forest50, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: C.forest800 }}>{c.otherName?.[0]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ flex: 1, fontSize: 17, fontWeight: '700' }} numberOfLines={1}>{c.otherName}</Text>
                      <Text style={{ fontSize: 13, color: c.unreadCount ? C.forest800 : C.muted, fontWeight: c.unreadCount ? '700' : '400' }}>{when(c.lastMessageAt)}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={{ flex: 1, fontSize: 15, color: c.unreadCount ? C.text : C.sub, fontWeight: c.unreadCount ? '600' : '400' }} numberOfLines={1}>{c.lastMessagePreview}</Text>
                      {c.unreadCount > 0 && <View style={{ minWidth: 24, height: 24, borderRadius: 12, backgroundColor: C.forest800, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{c.unreadCount}</Text></View>}
                    </View>
                  </View>
                </Pressable>
              ))}
            </Card>
          )}
          {others.length > 0 && (
            <View style={{ gap: 8 }}>
              <H2>{isEngineer ? 'Çiftçilerim' : 'Mühendisler'}</H2>
              <Card style={{ paddingVertical: 0 }}>
                {others.map((c, i) => (
                  <Pressable key={c.userId} onPress={() => open(c.userId)} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
                    <UserRound size={26} color={C.forest700} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: '700' }}>{c.name}</Text>
                      {(c.companyName || c.district) && <Text style={{ fontSize: 14, color: C.sub }}>{[c.companyName, c.district].filter(Boolean).join(' · ')}</Text>}
                    </View>
                    <Text style={{ color: C.forest800, fontWeight: '700' }}>Yaz</Text><ChevronRight size={18} color={C.forest800} />
                  </Pressable>
                ))}
              </Card>
            </View>
          )}
        </View>
      )}
    </Screen>
  )
}
