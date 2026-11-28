<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Modal from "@/ui/components/modal/Modal.vue";
import WikiModal from "@/ui/components/wiki-modal/WikiModal.vue";
import { ExpGrindPresenter } from "@/presentation/presenters/exp-grind/exp-grind.presenter";
import type {
  ExpBattleKind,
  ExpBattleStatus,
  ExpGrindScope,
  ExpGrindSource,
} from "@/presentation/viewmodels/exp-grind/exp-grind.viewmodel";
import { useGameState } from "@/ui/composables/use-game-state";
import { useVisitedMapsStore } from "@/state/stores/use-visited-maps-store";

const props = defineProps<{ isOpen: boolean }>();
const emit = defineEmits<{ (e: "close"): void }>();
const gameState = useGameState();
const visitedMaps = useVisitedMapsStore();
const { t } = useI18n();
const category = ref<"monsters" | "npcs" | "dna">("monsters");
const scope = ref<ExpGrindScope>("current");
const source = ref<ExpGrindSource>("all");
const sortBy = ref<"exp" | "efficiency" | "dvexp" | "bits">("efficiency");
const query = ref("");
const battleSubtab = ref<"available" | "upcoming">("available");
const battleStatus = ref<"all" | "available" | "charismaExceeded" | "missingCharisma" | "missingTrophy">("all");
const battleKind = ref<"all" | ExpBattleKind>("all");
const battleMap = ref<"all" | "current" | "visited">("all");
const dnaStatus = ref<"all" | "available" | "locked" | "defeated">("all");
const selectedNpcId = ref<string | null>(null);

const currentMapId = computed(() => {
  const { mapId, previousMapId } = gameState.value.player;
  return mapId === "0600" || mapId === "0700" ? previousMapId : mapId;
});

const enemyRows = computed(() =>
  ExpGrindPresenter.getEnemies(
    gameState.value.journal,
    gameState.value.player.mapId,
    gameState.value.player.previousMapId,
    gameState.value.player.seabedRoute,
    visitedMaps.visitedMapIds,
    scope.value,
  )
    .filter((enemy) => {
      const search = query.value.trim().toLocaleLowerCase();
      const matchesText =
        search === "" ||
        enemy.name.toLocaleLowerCase().includes(search) ||
        enemy.maps.some((mapId) => t(`map.${mapId}`).toLocaleLowerCase().includes(search));
      return matchesText && (source.value === "all" || enemy.sources.includes(source.value));
    })
    .sort((first, second) => {
      if (sortBy.value === "efficiency") return second.efficiency - first.efficiency;
      if (sortBy.value === "dvexp") return second.dvexp - first.dvexp;
      if (sortBy.value === "bits") return second.bits - first.bits;
      return second.exp - first.exp;
    }),
);

const battles = computed(() =>
  ExpGrindPresenter.getCharacterBattles(
    gameState.value,
    gameState.value.player.mapId,
    visitedMaps.visitedMapIds,
  ),
);
const battleRows = computed(() => {
  const statusSet: ExpBattleStatus[] =
    battleSubtab.value === "available"
      ? ["available", "charismaExceeded"]
      : ["missingCharisma", "missingTrophy"];
  const search = query.value.trim().toLocaleLowerCase();
  return battles.value[battleSubtab.value].filter((battle) => {
    if (battleStatus.value !== "all" && battle.status !== battleStatus.value) return false;
    if (!statusSet.includes(battle.status)) return false;
    if (battleKind.value !== "all" && battle.kind !== battleKind.value) return false;
    if (battleMap.value === "current" && !battle.isCurrentMap) return false;
    if (battleMap.value === "visited" && !battle.isVisitedMap) return false;
    const name = t(battle.nameKey).toLocaleLowerCase();
    return (
      search === "" ||
      name.includes(search) ||
      battle.id.toLocaleLowerCase().includes(search) ||
      t(`map.${battle.locationId}`).toLocaleLowerCase().includes(search)
    );
  });
});
const dnaRows = computed(() => {
  const search = query.value.trim().toLocaleLowerCase();
  return ExpGrindPresenter.getDnaEnemies(gameState.value)
    .filter((enemy) => dnaStatus.value === "all" || enemy.status === dnaStatus.value)
    .filter(
      (enemy) =>
        search === "" ||
        enemy.name.toLocaleLowerCase().includes(search) ||
        enemy.partner.toLocaleLowerCase().includes(search) ||
        t(`map.${enemy.locationId}`).toLocaleLowerCase().includes(search),
    );
});
const resultCount = computed(() =>
  category.value === "monsters"
    ? enemyRows.value.length
    : category.value === "npcs"
      ? battleRows.value.length
      : dnaRows.value.length,
);

watch(
  () => props.isOpen,
  (isOpen) => {
    if (isOpen && category.value === "monsters" && scope.value === "current" && enemyRows.value.length === 0 && visitedMaps.visitedMapIds.length > 0) {
      scope.value = "visited";
    }
  },
);

watch(battleSubtab, () => {
  battleStatus.value = "all";
});

function openNpc(id: string): void {
  selectedNpcId.value = id;
}

function closeWiki(): void {
  selectedNpcId.value = null;
}

function clearVisitedMaps(): void {
  visitedMaps.resetVisitedMaps();
  visitedMaps.recordMapVisit(currentMapId.value);
}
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
      <div class="flex w-full items-center justify-between pr-3">
        <h2 class="text-sm font-bold uppercase tracking-widest text-amber-300">{{ $t("expGrind.title") }}</h2>
        <span class="text-xs text-gray-400">{{ resultCount }} {{ $t("expGrind.results") }}</span>
      </div>
    </template>
    <div class="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <nav class="flex gap-2 border-b border-blue-900/60 pb-2">
        <button
          v-for="tab in ['monsters', 'npcs', 'dna'] as const"
          :key="tab"
          class="rounded border px-3 py-1.5 text-xs font-bold uppercase"
          :class="category === tab ? 'border-cyan-400 bg-cyan-950 text-cyan-100' : 'border-blue-900 text-gray-400'"
          @click="category = tab"
        >{{ $t(`expGrind.category.${tab}`) }}</button>
      </nav>

      <div class="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
        <input v-model="query" type="search" :placeholder="t('expGrind.search')" class="rounded border border-blue-800 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400" />

        <template v-if="category === 'monsters'">
          <select v-model="scope" class="rounded border border-blue-800 bg-[#001122] px-3 py-2 text-sm text-white">
            <option value="current">{{ $t("expGrind.current") }}</option>
            <option value="visited">{{ $t("expGrind.visited", { count: visitedMaps.visitedMapIds.length }) }}</option>
            <option value="all">{{ $t("expGrind.allMaps") }}</option>
          </select>
          <select v-model="source" class="rounded border border-blue-800 bg-[#001122] px-3 py-2 text-sm text-white">
            <option value="all">{{ $t("expGrind.allSources") }}</option>
            <option value="walking">{{ $t("expGrind.walking") }}</option>
            <option value="fishing">{{ $t("expGrind.fishing") }}</option>
            <option value="kickingTree">{{ $t("expGrind.kickingTree") }}</option>
            <option value="boss">{{ $t("expGrind.boss") }}</option>
            <option value="seabed">{{ $t("expGrind.seabed") }}</option>
          </select>
          <select v-model="sortBy" class="rounded border border-blue-800 bg-[#001122] px-3 py-2 text-sm text-white">
            <option value="efficiency">{{ $t("expGrind.efficiency") }}</option>
            <option value="exp">{{ $t("expGrind.expSort") }}</option>
            <option value="dvexp">{{ $t("expGrind.dvexpSort") }}</option>
            <option value="bits">{{ $t("expGrind.bitsSort") }}</option>
          </select>
        </template>
        <template v-else-if="category === 'npcs'">
          <select v-model="battleSubtab" class="rounded border border-blue-800 bg-[#001122] px-3 py-2 text-sm text-white">
            <option value="available">{{ $t("expGrind.battlesAvailable") }} ({{ battles.available.length }})</option>
            <option value="upcoming">{{ $t("expGrind.battlesUpcoming") }} ({{ battles.upcoming.length }})</option>
          </select>
          <select v-model="battleStatus" class="rounded border border-blue-800 bg-[#001122] px-3 py-2 text-sm text-white">
            <option value="all">{{ $t("expGrind.allStatuses") }}</option>
            <option v-if="battleSubtab === 'available'" value="available">{{ $t("expGrind.status.available") }}</option>
            <option v-if="battleSubtab === 'available'" value="charismaExceeded">{{ $t("expGrind.status.charismaExceeded") }}</option>
            <option v-if="battleSubtab === 'upcoming'" value="missingCharisma">{{ $t("expGrind.status.missingCharisma") }}</option>
            <option v-if="battleSubtab === 'upcoming'" value="missingTrophy">{{ $t("expGrind.status.missingTrophy") }}</option>
          </select>
          <select v-model="battleKind" class="rounded border border-blue-800 bg-[#001122] px-3 py-2 text-sm text-white">
            <option value="all">{{ $t("expGrind.allBattleTypes") }}</option>
            <option value="digimon">{{ $t("expGrind.digimonBattles") }}</option>
            <option value="card">{{ $t("expGrind.cardBattles") }}</option>
          </select>
          <select v-model="battleMap" class="rounded border border-blue-800 bg-[#001122] px-3 py-2 text-sm text-white">
            <option value="all">{{ $t("expGrind.allBattleMaps") }}</option>
            <option value="current">{{ $t("expGrind.current") }}</option>
            <option value="visited">{{ $t("expGrind.visitedOnly") }}</option>
          </select>
        </template>
        <template v-else>
          <select v-model="dnaStatus" class="rounded border border-blue-800 bg-[#001122] px-3 py-2 text-sm text-white">
            <option value="all">{{ $t("expGrind.allStatuses") }}</option>
            <option value="available">{{ $t("expGrind.status.available") }}</option>
            <option value="locked">{{ $t("expGrind.status.locked") }}</option>
            <option value="defeated">{{ $t("expGrind.status.defeated") }}</option>
          </select>
        </template>
      </div>

      <div v-if="category === 'monsters' && scope === 'visited'" class="flex items-center justify-between text-xs text-gray-400">
        <span>{{ $t("expGrind.visitedHelp") }}</span>
        <button class="text-red-300 hover:text-red-100" @click="clearVisitedMaps">{{ $t("expGrind.clearVisited") }}</button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto custom-scroll">
        <table class="w-full border-collapse text-left text-xs">
          <thead class="sticky top-0 bg-[#001122] text-blue-200">
            <tr v-if="category === 'monsters'">
              <th class="p-2">{{ $t("expGrind.enemy") }}</th><th class="p-2">{{ $t("expGrind.level") }}</th><th class="p-2">{{ $t("expGrind.rewards") }}</th><th class="p-2">{{ $t("expGrind.efficiency") }}</th><th class="p-2">{{ $t("expGrind.locations") }}</th>
            </tr>
            <tr v-else-if="category === 'npcs'">
              <th class="p-2">{{ $t("expGrind.character") }}</th><th class="p-2">{{ $t("expGrind.battle") }}</th><th class="p-2">{{ $t("expGrind.rewards") }}</th><th class="p-2">{{ $t("expGrind.requirements") }}</th><th class="p-2">{{ $t("expGrind.locations") }}</th>
            </tr>
            <tr v-else>
              <th class="p-2">{{ $t("expGrind.enemy") }}</th><th class="p-2">{{ $t("expGrind.level") }}</th><th class="p-2">{{ $t("expGrind.partner") }}</th><th class="p-2">{{ $t("expGrind.rewards") }}</th><th class="p-2">{{ $t("expGrind.locations") }}</th><th class="p-2">{{ $t("expGrind.statusLabel") }}</th>
            </tr>
          </thead>
          <tbody v-if="category === 'monsters'">
            <tr v-for="enemy in enemyRows" :key="enemy.id" class="border-t border-blue-950 hover:bg-blue-950/40">
              <td class="p-2 font-semibold text-white">{{ enemy.name }}</td>
              <td class="p-2">Lv {{ enemy.level }}<div class="text-gray-500">{{ enemy.hp }} HP</div></td>
              <td class="p-2 text-amber-100">{{ enemy.exp }} EXP<div class="text-gray-400">{{ enemy.dvexp }} DVEXP · {{ enemy.bits }} BITS</div></td>
              <td class="p-2 text-cyan-200">{{ enemy.efficiency.toFixed(2) }} EXP/HP</td>
              <td class="max-w-60 p-2 text-gray-300"><span v-for="(mapId, index) in enemy.maps" :key="mapId">{{ index ? ", " : "" }}{{ t(`map.${mapId}`) }}</span><div class="text-[0.65rem] text-gray-500">{{ enemy.sources.map((item) => t(`expGrind.${item}`)).join(" · ") }}</div></td>
            </tr>
            <tr v-if="enemyRows.length === 0"><td colspan="5" class="p-8 text-center text-gray-400">{{ $t("expGrind.noResults") }}</td></tr>
          </tbody>
          <tbody v-else-if="category === 'npcs'">
            <tr v-for="battle in battleRows" :key="battle.id" class="border-t border-blue-950 hover:bg-blue-950/40">
              <td class="p-2"><button class="font-semibold text-white hover:text-cyan-200" @click="openNpc(battle.id.split(':')[1]!)">{{ t(battle.nameKey) }}</button><div class="text-[0.65rem] text-gray-500">{{ $t(`expGrind.source.${battle.source}`) }}</div></td>
              <td class="p-2 capitalize">{{ battle.kind }} · {{ $t("expGrind.tier", { tier: battle.tier }) }}<div v-if="battle.kind === 'card'" class="text-gray-500">{{ $t("boosters." + battle.boosterId + ".name") }}</div><div v-else class="text-gray-500">{{ battle.party.map((member) => `${member.name} Lv ${member.level}`).join(", ") }}</div></td>
              <td class="p-2 text-amber-100">{{ battle.exp }} EXP<div class="text-gray-400">{{ battle.dvexp }} DVEXP · {{ battle.bits }} BITS</div></td>
              <td class="p-2 text-gray-300">{{ battle.charismaMin }}<span v-if="battle.charismaMax !== undefined">–{{ battle.charismaMax }}</span> {{ $t("expGrind.charisma") }}<div class="text-[0.65rem] text-amber-300">{{ $t(`expGrind.status.${battle.status}`) }}</div></td>
              <td class="p-2 text-gray-300">{{ t(`map.${battle.locationId}`) }}<div v-if="battle.trophyRequired" class="text-[0.65rem] text-gray-500">{{ $t(`expGrind.trophy.${battle.trophyRequired}`) }}</div></td>
            </tr>
            <tr v-if="battleRows.length === 0"><td colspan="5" class="p-8 text-center text-gray-400">{{ $t("expGrind.noResults") }}</td></tr>
          </tbody>
          <tbody v-else>
            <tr v-for="enemy in dnaRows" :key="enemy.id" class="border-t border-blue-950 hover:bg-blue-950/40">
              <td class="p-2 font-semibold text-white">{{ enemy.name }}</td>
              <td class="p-2">Lv {{ enemy.level }}<div class="text-gray-500">{{ enemy.hp }} HP</div></td>
              <td class="p-2">{{ enemy.partner }}<div class="text-gray-500">{{ enemy.driAgent }}</div><div class="text-[0.65rem] text-gray-500">{{ $t("expGrind.partyLevelRange", { min: enemy.minimumPartyLevel, max: enemy.maximumPartyLevel }) }}</div></td>
              <td class="p-2 text-amber-100">{{ enemy.exp }} EXP<div class="text-gray-400">{{ enemy.dvexp }} DVEXP · {{ enemy.bits }} BITS</div></td>
              <td class="p-2 text-gray-300">{{ t(`map.${enemy.locationId}`) }}<div class="text-cyan-200">{{ enemy.efficiency.toFixed(2) }} EXP/HP</div></td>
              <td class="p-2 text-amber-300">{{ $t(`expGrind.status.${enemy.status}`) }}</td>
            </tr>
            <tr v-if="dnaRows.length === 0"><td colspan="6" class="p-8 text-center text-gray-400">{{ $t("expGrind.noResults") }}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </Modal>
  <WikiModal :is-open="selectedNpcId !== null" :enemy-id="null" :npc-id="selectedNpcId" @close="closeWiki" />
</template>
