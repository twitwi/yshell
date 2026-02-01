import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { parseHash } from 'yjs-datatools/hash'
import { setupYjs, connected } from 'yjs-datatools/ysetup'

export const useLocalStore = defineStore(
  'local',
  () => {
    // like setup() in a component
    return {
      config: ref(''),
    }
  },
  {
    persist: { key: import.meta.env.VITE_LS_LOCAL_KEY }, // persisted in localStorage
  },
)

export const yjsParsedConfig = computed(() => parseHash(useLocalStore().config))
export const yjsStatus = ref('disconnected')
export const yjsConnected = ref(false)
export const yjsError = ref('')
export const yjs = ref(undefined as undefined | ReturnType<typeof setupYjs>)

export async function doConnect(onlyDisconnect: boolean = false) {
  if (yjs.value && yjs.value.ws) {
    console.log(yjs.value.ws.wsconnected, yjs.value.ws.wsconnecting)
    yjs.value.ws.disconnect()
    yjs.value.ws.destroy()
    yjsStatus.value = 'disconnected'
    yjs.value = undefined
    yjsConnected.value = false
    yjsError.value = ''
  }
  if (onlyDisconnect) {
    return
  }
  if (!yjsParsedConfig.value.server || !yjsParsedConfig.value.docname) {
    yjsError.value = 'Invalid config'
    return
  }
  yjsStatus.value = 'setting up'
  const newyjs = setupYjs(yjsParsedConfig.value, { indexeddb: false })
  if (!newyjs.ws) {
    throw new Error('WebSocketProvider not set up')
  }
  yjsStatus.value = 'waiting for connection'
  await connected(newyjs)
  yjsStatus.value = 'connected'
  const deco = () => {
    yjsStatus.value = 'disconnected'
    yjsConnected.value = false
  }
  newyjs.ws.on('connection-close', deco)
  newyjs.ws.on('connection-error', deco)
  newyjs.ws.on('status', (st) => {
    yjsStatus.value = st.status
    yjsConnected.value = st.status === 'connected'
  })
  yjs.value = newyjs
  yjsConnected.value = true
}
