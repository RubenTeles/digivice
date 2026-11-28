<script setup lang="ts">
import { ref } from "vue";
import CardAlbumModal from "@/ui/components/card-album-modal/CardAlbumModal.vue";

const emit = defineEmits<{
  (e: "show-tooltip", event: MouseEvent): void;
  (e: "move-tooltip", event: MouseEvent): void;
  (e: "hide-tooltip"): void;
}>();
const isOpen = ref(false);
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center justify-center text-[1.2rem] leading-none opacity-90 transition hover:scale-110 hover:opacity-100"
    @click="isOpen = true"
    @mouseenter="emit('show-tooltip', $event)"
    @mousemove="emit('move-tooltip', $event)"
    @mouseleave="emit('hide-tooltip')"
  >🃏</button>
  <CardAlbumModal :is-open="isOpen" @close="isOpen = false" />
</template>
