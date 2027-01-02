// Sohbet ekranı. Yeni mesajlar 4 sn'de bir sorulur (anlık bağlantı sonraki sürümde).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { Check, CheckCheck, ClipboardList, MapPin, Search, Send } from 'lucide-react-native'
import { chatApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { useChat } from '../../context/ChatContext'
import { Spinner, useToast } from '../../components/ui'
import { C } from '../../components/theme'

const time = (iso) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
const dayKey = (iso) => new Date(iso).toDateString()
const dayText = (iso) => {
  const d = new Date(iso), t = new Date(), y = new Date(Date.now() - 864e5)
  if (d.toDateString() === t.toDateString()) return 'Bugün'
  if (d.toDateString() === y.toDateString()) return 'Dün'
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
}
const REF_ICON = { Arazi: MapPin, Recete: ClipboardList, Teshis: Search }

export default function Chat() {
  const { id } = useLocalSearchParams()
  const nav = useNavigation()
  const router = useRouter()
  const toast = useToast()
  const { user } = useAuth()
  const { refresh } = useChat()
  const [conv, setConv] = useState(null)
  const [msgs, setMsgs] = useState(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef(null)
  const headerHeight = useHeaderHeight()

  const load = useCallback(async () => {
    try {
      const m = await chatApi.messages(id)
      setMsgs((old) => (old && old.length === m.length && old.at(-1)?.id === m.at(-1)?.id && old.at(-1)?.readAt === m.at(-1)?.readAt ? old : m))
      if (m.some((x) => x.senderId !== user.id && !x.readAt)) { await chatApi.read(id); refresh() }
    } catch (e) { toast(e.message, 'error') }
  }, [id, user.id, refresh, toast])

  useEffect(() => { chatApi.conversation(id).then(setConv).catch(() => {}) }, [id])
  useLayoutEffect(() => { if (conv) nav.setOptions({ title: conv.otherName }) }, [conv, nav])
  useFocusEffect(useCallback(() => {
    load()
    const t = setInterval(load, 4000)
    return () => clearInterval(t)
  }, [load]))

  const send = async () => {
    const t = text.trim()
    if (!t) return
    setSending(true)
    try { const m = await chatApi.send(id, { text: t, refType: null, refId: null }); setText(''); setMsgs((x) => [...(x ?? []), m]) }
    catch (e) { toast(e.message, 'error') } finally { setSending(false) }
  }

  const openRef = (r) => {
    if (r.type === 'Arazi') router.push(`/arazi/${r.id}`)
    else if (r.type === 'Recete') router.push('/receteler')
  }

  // Ters liste: en yeni mesaj altta, klavye açılınca da görünür kalır.
  const data = [...(msgs ?? [])].reverse()
  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: '#eef1ec' }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={headerHeight}>
        {!msgs ? <Spinner /> : (
          <FlatList
            ref={listRef} inverted data={data} keyExtractor={(m) => String(m.id)}
            contentContainerStyle={{ padding: 12, gap: 6 }}
            ListEmptyComponent={<Text style={{ textAlign: 'center', color: C.sub, padding: 24, transform: [{ scaleY: -1 }] }}>İlk mesajı siz yazın.</Text>}
            renderItem={({ item: m, index }) => {
              const mine = m.senderId === user.id
              const prev = data[index + 1]
              const Icon = m.ref ? REF_ICON[m.ref.type] ?? Search : null
              return (
                <View>
                  {(!prev || dayKey(prev.createdAt) !== dayKey(m.createdAt)) && (
                    <Text style={{ alignSelf: 'center', fontSize: 13, color: C.sub, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, marginVertical: 8 }}>{dayText(m.createdAt)}</Text>
                  )}
                  <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '84%', backgroundColor: mine ? C.forest800 : '#fff', borderRadius: 16, borderBottomRightRadius: mine ? 4 : 16, borderBottomLeftRadius: mine ? 16 : 4, padding: 10, paddingHorizontal: 12 }}>
                    {m.ref && (
                      <Pressable onPress={() => openRef(m.ref)} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: mine ? 'rgba(255,255,255,.12)' : C.forest50, borderRadius: 10, padding: 8, marginBottom: m.text ? 6 : 0 }}>
                        <Icon size={20} color={mine ? '#fff' : C.forest800} />
                        <View style={{ flexShrink: 1 }}>
                          <Text style={{ fontWeight: '700', color: mine ? '#fff' : C.text }}>{m.ref.title}</Text>
                          {m.ref.subtitle && <Text style={{ fontSize: 13, color: mine ? C.forest100 : C.sub }}>{m.ref.subtitle}</Text>}
                        </View>
                      </Pressable>
                    )}
                    {m.text ? <Text style={{ fontSize: 16, color: mine ? '#fff' : C.text, lineHeight: 22 }}>{m.text}</Text> : null}
                    <View style={{ flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Text style={{ fontSize: 12, color: mine ? C.forest100 : C.muted }}>{time(m.createdAt)}</Text>
                      {mine && (m.readAt ? <CheckCheck size={15} color="#7dd3fc" /> : <Check size={15} color={C.forest100} />)}
                    </View>
                  </View>
                </View>
              )
            }}
          />
        )}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line }}>
          <TextInput
            value={text} onChangeText={setText} placeholder="Mesajınızı yazın" placeholderTextColor={C.muted} multiline maxLength={2000}
            style={{ flex: 1, minHeight: 48, maxHeight: 140, borderRadius: 24, borderWidth: 1, borderColor: C.zinc300, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 16, color: C.text }}
          />
          <Pressable onPress={send} disabled={!text.trim() || sending} accessibilityLabel="Gönder"
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.forest800, alignItems: 'center', justifyContent: 'center', opacity: !text.trim() || sending ? 0.5 : 1 }}>
            <Send size={22} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
