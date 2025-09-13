<script setup generic="T" lang="ts">

type KT = keyof T

const {
  idProp = 'id' as KT,
  parentIdProp = 'pid' as KT,
  parentIdValue = undefined,
  items,
} = defineProps<{
  idProp?: KT,
  parentIdProp?: KT,
  parentIdValue?: KT,
  items: Array<T>,
}>()

</script>

<template>
  <ul v-if="items && items.length > 0">
    <li v-for="item in items.filter(o => o[parentIdProp] === parentIdValue)" :key="item[idProp] as string">
      <slot :item="item" ></slot>
      <NestedUlFromFlat :items="items" :parent-id-value="item[idProp] as KT">
        <!-- @vue-expect-error -->
        <template v-slot="{ item }">
          <slot :item="item" ></slot>
        </template>
      </NestedUlFromFlat>
    </li>
  </ul>
</template>

<style scoped>
ul {
  border-left: 3px solid gray;
}
</style>
