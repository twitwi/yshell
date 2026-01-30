<script setup lang="ts">

import { inputSend, type ShellState } from '@/shell-commands'
import { doConnect, useLocalStore, yjsConnected, yjsStatus } from '@/stores/persist'
import { reactive } from 'vue'

const local = useLocalStore()

const initHistory: string[] = ['cd yjsfs', 'cd _ ; ls' , 'cd BOX ; rm id:TEST ; rm root: ; initbox2']

const shellState = reactive({
  cwd: '/' as string,
  cwdType: 'root' as string,
  input: '' as string,
  output: '' as string,
  links: [] as string[],
  history: initHistory as string[],
  historyDelta: -1,
} as ShellState)

function historyMove(delta: number, state?: ShellState) {
  state ??= shellState
  const { history, historyDelta } = state
  const newDelta = historyDelta + delta
  if (newDelta < 0 || newDelta >= history.length) {
    return
  }
  if (newDelta !== historyDelta) {
    state.historyDelta = newDelta
    state.input = history[historyDelta]
  }
}

function doInputSend(state?: ShellState) {
  state ??= shellState
  inputSend(state)
}

function promptConfig() {
  const newConfig = prompt('Yjs Config (server::doc::token)', local.config)
  if (newConfig !== null) {
    local.config = newConfig
    /*await*/ doConnect()
  }
}
</script>

<template>
  <main>
    <h3 @click="promptConfig()">Shell on: {{ local.config }} ({{ yjsStatus }})</h3>
    <div :class="{ terminal: true, connected: yjsConnected }">
      <pre class="cwd">{{ shellState.cwd }} ({{ shellState.cwdType }})</pre>
      <input :disabled="!yjsConnected" class="input" type="text" v-model="shellState.input" @keydown.enter="doInputSend()" @keydown.up="historyMove(1)" @keydown.down="historyMove(-1)" />
      <div class="links">
        <a v-for="l in shellState.links" :key="l" :href="l" :title="l">{{ l }}</a>
      </div>
      <pre class="output">{{ shellState.output }}</pre>
      <div class="filter"></div>
    </div>
  </main>
</template>

<style scoped>
.terminal:not(.connected) {
  opacity: 0.7p;
  filter: grayscale(1) blur(1px);
  pointer-events: none;

  .filter {
    position: absolute;
    inset: 0;
    background: #777;
    opacity: 0.3;
  }
}

.cwd {
  background: #222;
  color: #6f6;
  padding: 0.2em 1em;
  font-family: monospace;
  font-size: 1.2em;
  box-sizing: border-box;
}
.input {
  margin: 1em;
  box-sizing: border-box;
  width: calc(100% - 2em);
  font-family: monospace;
  font-size: 1.2em;
  box-sizing: border-box;
}
.output {
  background: #222;
  color: #bfb;
  padding: 1em;
  font-family: monospace;
  font-size: 1.2em;
  min-height: 20em;
  box-sizing: border-box;
  flex: 1;
}
main {
  display: flex;
  flex-direction: column;
  & > h3 {
    flex: 0;
  }
  & > .terminal {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  height: 100%;
}
</style>
