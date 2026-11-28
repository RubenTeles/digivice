<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { CardAlbumPresenter } from "@/presentation/presenters/card-album/card-album.presenter";
import { ImageCatalog } from "@/ui/catalogs/image.catalog";
import { useGameState } from "@/ui/composables/use-game-state";
import Modal from "@/ui/components/modal/Modal.vue";

defineProps<{ isOpen: boolean }>();
const emit = defineEmits<{ (e: "close"): void }>();
const gameState = useGameState();
const { t } = useI18n();
const tab = ref<"cards" | "boosters">("cards");
const page = ref(0);
const cardsPerPage = 24;
const viewModel = computed(() => CardAlbumPresenter.getViewModel(gameState.value.cardInventory));
const pages = computed(() => Math.ceil(viewModel.value.cards.length / cardsPerPage));
const visibleCards = computed(() =>
  viewModel.value.cards.slice(page.value * cardsPerPage, (page.value + 1) * cardsPerPage),
);
</script>

<template>
  <Modal
    :is-open="isOpen"
    max-width="max-w-6xl"
    max-height="max-h-[90vh]"
    panel-class="h-[min(90vh,850px)]"
    @close="emit('close')"
  >
    <template #header>
      <div class="flex w-full items-center justify-between gap-4 pr-3">
        <h2 class="text-sm font-bold uppercase tracking-widest text-cyan-200">
          {{ $t("cardAlbum.title") }}
        </h2>
        <span class="text-xs text-blue-200">
          <template v-if="tab === 'cards'">
            {{ $t("cardAlbum.collected", { owned: viewModel.ownedCards, total: viewModel.cards.length }) }}
            · {{ $t("cardAlbum.copies", { count: viewModel.totalCopies }) }}
          </template>
          <template v-else>
            {{ $t("cardAlbum.boostersComplete", { owned: viewModel.completedBoosters, total: viewModel.boosters.length }) }}
          </template>
        </span>
      </div>
    </template>
    <div class="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex gap-2">
          <button
            v-for="item in ['cards', 'boosters'] as const"
            :key="item"
            class="rounded border px-3 py-1 text-xs uppercase"
            :class="tab === item ? 'border-cyan-400 bg-cyan-950 text-cyan-100' : 'border-blue-900 text-gray-400'"
            @click="tab = item"
          >
            {{ $t(`cardAlbum.${item}`) }}
          </button>
        </div>
        <div v-if="tab === 'cards'" class="flex items-center gap-2 text-xs">
          <button class="rounded border border-blue-800 px-2 py-1 disabled:opacity-40" :disabled="page === 0" @click="page--">‹</button>
          <span>{{ page + 1 }} / {{ pages }}</span>
          <button class="rounded border border-blue-800 px-2 py-1 disabled:opacity-40" :disabled="page + 1 >= pages" @click="page++">›</button>
        </div>
      </div>
      <div v-if="tab === 'cards'" class="grid min-h-0 flex-1 grid-cols-4 gap-2 overflow-y-auto custom-scroll sm:grid-cols-6 lg:grid-cols-8">
        <article
          v-for="card in visibleCards"
          :key="card.id"
          class="relative flex min-h-0 flex-col items-center justify-center gap-1 rounded border p-2"
          :class="card.owned ? 'border-cyan-700 bg-blue-950/70' : 'border-blue-950 bg-black/40 opacity-50 grayscale'"
          :title="`${t(`card.${card.id}.name`)} (${card.owned})`"
        >
          <img
            :src="ImageCatalog.getCardImageUrl(card.imageName) ?? undefined"
            :alt="t(`card.${card.id}.name`)"
            class="h-20 max-w-full object-contain rendering-pixelated"
          />
          <span class="max-w-full truncate text-center text-[0.6rem]">{{ t(`card.${card.id}.name`) }}</span>
          <span class="absolute right-1 top-1 rounded bg-black/80 px-1 text-[0.6rem]">×{{ card.owned }}</span>
        </article>
      </div>
      <div v-else class="grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-y-auto custom-scroll sm:grid-cols-3 lg:grid-cols-5">
        <article v-for="booster in viewModel.boosters" :key="booster.id" class="rounded border border-blue-800 bg-black/40 p-3">
          <h3 class="flex items-center justify-between gap-2 text-xs font-bold text-cyan-200">
            <span>{{ t(booster.nameKey) }}</span>
            <span class="font-mono text-[0.65rem] text-gray-400">{{ booster.code }}</span>
          </h3>
          <div class="mt-2 flex justify-between text-xs"><span>{{ booster.owned }} / {{ booster.total }}</span><span>{{ booster.total ? Math.round(booster.owned / booster.total * 100) : 0 }}%</span></div>
          <div class="mt-1 h-1.5 overflow-hidden rounded bg-blue-950">
            <div class="h-full bg-cyan-400" :style="{ width: `${booster.total ? booster.owned / booster.total * 100 : 0}%` }" />
          </div>
          <p v-if="booster.total > 0 && booster.owned === booster.total" class="mt-2 text-[0.65rem] font-bold text-amber-300">{{ $t("cardAlbum.complete") }}</p>
        </article>
      </div>
    </div>
  </Modal>
</template>
