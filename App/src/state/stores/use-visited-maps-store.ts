import { defineStore } from "pinia";
import { ref } from "vue";
import { MapId } from "@/shared/constants/map-id.constant";
import { MapRepository } from "@/presentation/repositories/map.repository";

const StorageKey = "digivice-visited-maps";

function loadVisitedMaps(): string[] {
  if (typeof localStorage === "undefined") {
    return [];
  }

  try {
    const stored: unknown = JSON.parse(localStorage.getItem(StorageKey) ?? "[]");
    if (!Array.isArray(stored)) {
      return [];
    }

    const availableMaps = new Set(MapRepository.getMapIdsWithWorldLocation());
    return stored.filter(
      (id): id is string =>
        typeof id === "string" &&
        availableMaps.has(id) &&
        id !== MapId.digimonBattle &&
        id !== MapId.cardBattle,
    );
  } catch {
    return [];
  }
}

export const useVisitedMapsStore = defineStore("visitedMaps", () => {
  const visitedMapIds = ref<string[]>(loadVisitedMaps());

  function recordMapVisit(mapId: string): void {
    if (
      mapId === MapId.digimonBattle ||
      mapId === MapId.cardBattle ||
      !MapRepository.getMapIdsWithWorldLocation().includes(mapId) ||
      visitedMapIds.value.includes(mapId)
    ) {
      return;
    }

    visitedMapIds.value.push(mapId);
    localStorage.setItem(StorageKey, JSON.stringify(visitedMapIds.value));
  }

  function resetVisitedMaps(): void {
    visitedMapIds.value = [];
    localStorage.removeItem(StorageKey);
  }

  return { visitedMapIds, recordMapVisit, resetVisitedMaps };
});
