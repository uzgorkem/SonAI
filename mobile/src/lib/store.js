// Oturum ve ayarların telefonda saklanması. Jeton (token) güvenli depoda tutulur.
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const secure = Platform.OS !== 'web'
export const kv = {
  get: async (k) => { const v = await AsyncStorage.getItem(k); return v ? JSON.parse(v) : null },
  set: (k, v) => (v == null ? AsyncStorage.removeItem(k) : AsyncStorage.setItem(k, JSON.stringify(v))),
}
export const tokenStore = {
  get: () => (secure ? SecureStore.getItemAsync('sonai_token') : AsyncStorage.getItem('sonai_token')),
  set: (t) => (secure
    ? (t ? SecureStore.setItemAsync('sonai_token', t) : SecureStore.deleteItemAsync('sonai_token'))
    : (t ? AsyncStorage.setItem('sonai_token', t) : AsyncStorage.removeItem('sonai_token'))),
}
