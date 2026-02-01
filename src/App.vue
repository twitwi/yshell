<script setup lang="ts">
import { RouterView } from 'vue-router'
import { NButton, NButtonGroup, NConfigProvider, NIcon } from 'naive-ui'
import { bindRouterLink, getTheme } from './main-naiveui'
import { doConnect, yjsConnected } from './stores/persist'
import MyIcons from './components/MyIcons.vue'

const color = import.meta.env.VITE_THEME_HEXCOLOR
const theme = getTheme(color)

</script>

<template>
  <NConfigProvider :theme-overrides="theme">
    <div id="root" ref="root" :class="{ connected: yjsConnected }">
      <!--component :is="'style'">:root { --vh: {{ windowHeight }}px; }</component-->
      <header>
        <nav>
          <NButtonGroup class="header">
            <NButton style="flex:0;" @click="() => { if (!yjsConnected) {doConnect()} else {doConnect(true)} }" >
              <MyIcons class="plug" :name="yjsConnected ? 'connected' : 'disconnected'" />
            </NButton>
            <NButton v-bind="bindRouterLink('home')" style="flex: 1"><MyIcons name="terminal"/></NButton>
            <NButton v-bind="bindRouterLink('config')" style="flex: 0"><MyIcons name="settings"/><NIcon>
            </NIcon> </NButton>
          </NButtonGroup>
        </nav>
      </header>
      <div class="router-view">
        <RouterView />
      </div>
    </div>
  </NConfigProvider>
</template>

<style>
.plug svg {
  #root:not(.connected) & {
    color: red;
  }
}
.TODO {
  background: red;
  opacity: 0.3;
}
:root {
  --copied: #bfb;
  --vh: 100vh;
}
html,
body,
#root {
  padding: 0;
  margin: 0;
  border: none;
  height: var(--vh);
}
#root {
  background: white; /* for FS */
  display: flex;
  flex-direction: column;
  width: 100vw;
  > .header {
    flex: 0;
  }
  > .router-view {
    flex: 1;
    overflow-y: scroll;
    position: relative;
  }
}
.header {
  width: 100%;
  height: 3rem;
  display: flex;
  & > * {
    flex: 100;
  }
}
.router-view {
  height: calc(100vh - 3rem);
  padding: 1rem;
  overflow: scroll;
}
</style>
