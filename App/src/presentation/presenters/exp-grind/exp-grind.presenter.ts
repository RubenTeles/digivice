import type { Journal, Npc, State } from "@/state/models";
import type {
  ExpCharacterBattleViewModel,
  ExpDnaEnemyViewModel,
  ExpGrindEnemyViewModel,
  ExpGrindScope,
} from "@/presentation/viewmodels/exp-grind/exp-grind.viewmodel";
import { EnemyRepository } from "@/presentation/repositories/enemy.repository";
import { MapRepository } from "@/presentation/repositories/map.repository";
import { MapService } from "@/presentation/services/map.service";
import { LocationEncounterHelper } from "@/presentation/presenters/helper/location-encounter.helper";
import { TamerRepository } from "@/presentation/repositories/tamer.repository";
import { DuelIslandRepository } from "@/presentation/repositories/duel-island.repository";
import { NpcRepository } from "@/presentation/repositories/npc.repository";
import { NpcService } from "@/presentation/services/npc.service";
import { PartyService } from "@/presentation/services/party.service";
import { QuestService } from "@/presentation/services/quest.service";
import { StoryNpcDigimonBattleId } from "@/shared/constants/npc-battle.constant";
import "@/core/extensions/math.extensions";

const DnaEncounters = [
  { questId: "driAgentVeemon", name: "Paildramon", partner: "Veemon", agent: "DRI Matthew", level: 30, hp: 1000, exp: 250, bits: 500, dvexp: 30, locationId: "022D", min: 1, max: 30, leader: "byakkoLeader" },
  { questId: "driAgentAgumon", name: "MetalGreymon", partner: "Agumon", agent: "DRI Johann", level: 35, hp: 1200, exp: 300, bits: 600, dvexp: 35, locationId: "0233", min: 30, max: 45, leader: "seiryuLeader" },
  { questId: "driAgentGuilmon", name: "WarGrowlmon", partner: "Guilmon", agent: "DRI Jimmy", level: 35, hp: 1250, exp: 320, bits: 640, dvexp: 35, locationId: "023C", min: 30, max: 45, leader: "seiryuLeader" },
  { questId: "driAgentPatamon", name: "MagnaAngemon", partner: "Patamon", agent: "DRI Bob", level: 45, hp: 1600, exp: 420, bits: 840, dvexp: 45, locationId: "0239", min: 45, max: 60 },
  { questId: "driAgentRenamon", name: "Taomon", partner: "Renamon", agent: "DRI Taion", level: 45, hp: 1550, exp: 410, bits: 820, dvexp: 45, locationId: "024E", min: 45, max: 60 },
  { questId: "driAgentKotemon", name: "Kyukimon", partner: "Kotemon", agent: "DRI Ken", level: 55, hp: 2000, exp: 520, bits: 1040, dvexp: 55, locationId: "023F", min: 60, max: 90 },
  { questId: "driAgentKumamon", name: "GrapLeomon", partner: "Kumamon", agent: "DRI Claster", level: 55, hp: 2100, exp: 540, bits: 1080, dvexp: 55, locationId: "0241", min: 60, max: 90 },
  { questId: "driAgentMonmon", name: "Armormon", partner: "Monmon", agent: "DRI Mike", level: 55, hp: 2050, exp: 530, bits: 1060, dvexp: 55, locationId: "025C", min: 60, max: 90 },
] as const;

export class ExpGrindPresenter {
  private static getJournalNpc(state: State, id: string): Npc | undefined {
    return (state.npcs as unknown as Record<string, Npc | undefined>)[id];
  }

  private static buildParty(
    members: { enemyId: number; groupId?: number }[],
  ): { party: { enemyId: number; name: string; level: number; hp: number }[]; totalHp: number } {
    const party: { enemyId: number; name: string; level: number; hp: number }[] = [];
    for (const member of members) {
      const enemy = EnemyRepository.getEnemyByMemoryIdAndGroupId(member.enemyId, member.groupId ?? 0);
      if (enemy !== null) {
        party.push({ enemyId: member.enemyId, name: enemy.name, level: enemy.level, hp: enemy.hp });
      }
    }
    return { party, totalHp: party.reduce((total, member) => total + member.hp, 0) };
  }

  public static getCharacterBattles(
    state: State,
    currentMapId: string,
    visitedMapIds: string[],
  ): { available: ExpCharacterBattleViewModel[]; upcoming: ExpCharacterBattleViewModel[] } {
    const effectiveMapId =
      currentMapId === "0600" || currentMapId === "0700" ? state.player.previousMapId : currentMapId;
    const lastQuestStep = QuestService.getLastCompletedMainQuestStep(state.journal.mainQuest);
    const charisma = PartyService.getCharisma(state.party);
    const available: ExpCharacterBattleViewModel[] = [];
    const upcoming: ExpCharacterBattleViewModel[] = [];

    const addBattle = (
      id: string,
      nameKey: string,
      source: "tamer" | "npc",
      locationId: string,
      battleId: string,
      kind: "digimon" | "card",
      tier: number,
      exp: number,
      dvexp: number,
      bits: number,
      members: { enemyId: number; groupId?: number }[],
      charismaMin: number,
      charismaMax: number | undefined,
      trophyRequired: string | undefined,
      requirementsMet: boolean,
      won: boolean,
      secondBattleLocked = false,
      forcedUpcoming = false,
      boosterId?: number,
      folderId?: string,
    ): void => {
      if (won) return;
      const builtParty = this.buildParty(members);
      let status: ExpCharacterBattleViewModel["status"];
      if (charisma < charismaMin) status = "missingCharisma";
      else if (!requirementsMet || secondBattleLocked || forcedUpcoming) status = "missingTrophy";
      else if (charismaMax !== undefined && charisma > charismaMax) status = "charismaExceeded";
      else status = "available";
      const battle: ExpCharacterBattleViewModel = {
        id: `${source}:${id}:${battleId}:${kind}`,
        nameKey,
        source,
        locationId,
        battleId,
        kind,
        tier,
        status,
        exp,
        dvexp,
        bits,
        totalHp: builtParty.totalHp,
        efficiency: exp / Math.max(builtParty.totalHp, 1),
        party: builtParty.party,
        boosterId,
        folderId,
        charismaMin,
        charismaMax,
        trophyRequired,
        isCurrentMap: locationId === effectiveMapId,
        isVisitedMap: visitedMapIds.includes(locationId),
      };
      if (status === "missingCharisma" || status === "missingTrophy") upcoming.push(battle);
      else available.push(battle);
    };

    for (const [id, raw] of [
      ...Object.entries(TamerRepository.getTamerTable()),
      ...Object.entries(DuelIslandRepository.getDuelIslandTable()),
    ]) {
      const journalNpc = this.getJournalNpc(state, id);
      const opponentNameKey =
        TamerRepository.getTamerById(id) !== undefined
          ? `tamers.${id}.name`
          : `duelIsland.${id}.name`;
      for (const [battleId, rawBattle] of Object.entries(raw.digimonBattles ?? {})) {
        const charismaMin = rawBattle.charismaRequired.min;
        const charismaMax = rawBattle.charismaRequired.max;
        const isFirstDone = NpcService.isDigimonBattleCompleted(journalNpc, "first");
        addBattle(
          id, opponentNameKey, "tamer", raw.locationId, battleId, "digimon",
          battleId === "second" ? 2 : 1, rawBattle.exp, rawBattle.dvexp, rawBattle.bit,
          rawBattle.party, charismaMin, charismaMax, rawBattle.trophyRequired,
          NpcService.isTrophyRequirementMet(rawBattle.trophyRequired, state.importantItems),
          NpcService.isDigimonBattleCompleted(journalNpc, battleId),
          battleId === "second" && !isFirstDone,
        );
      }
      for (const [battleId, rawBattle] of Object.entries(raw.cardBattles ?? {})) {
        addBattle(
          id, opponentNameKey, "tamer", raw.locationId, battleId, "card",
          battleId === "second" ? 2 : 1, 0, 0, 0, [],
          rawBattle.charismaRequired.min, rawBattle.charismaRequired.max,
          rawBattle.trophyRequired,
          NpcService.isTrophyRequirementMet(rawBattle.trophyRequired, state.importantItems),
          false, false, false, rawBattle.boosterId, rawBattle.folderId,
        );
      }
    }

    for (const [id, raw] of Object.entries(NpcRepository.getNpcTable())) {
      const isAvailable = QuestService.isOnMainQuestRange(lastQuestStep, raw.mainQuestAvailabilityWindow);
      const hasFutureAvailability =
        raw.mainQuestAvailabilityWindow !== undefined &&
        lastQuestStep < raw.mainQuestAvailabilityWindow.starts;
      if (!isAvailable && !hasFutureAvailability) continue;
      addBattle(
        id, `npcs.${id}.name`, "npc", raw.locationId, StoryNpcDigimonBattleId,
        "digimon", 1, raw.exp, raw.dvexp, raw.bit, raw.party, 0, undefined,
        undefined, isAvailable,
        NpcService.isDigimonBattleCompleted(this.getJournalNpc(state, id), StoryNpcDigimonBattleId),
        false, !isAvailable,
      );
    }

    available.sort((first, second) => second.exp - first.exp);
    upcoming.sort(
      (first, second) =>
        first.charismaMin - second.charismaMin || second.exp - first.exp,
    );
    return { available, upcoming };
  }

  public static getDnaEnemies(state: State): ExpDnaEnemyViewModel[] {
    const partyLevel = PartyService.getLevel(state.party);
    const lastQuestStep = QuestService.getLastCompletedMainQuestStep(state.journal.mainQuest);
    return DnaEncounters.map((definition) => {
      const quest = state.journal.driAgents.find((item) => item.id === definition.questId);
      const defeated =
        quest?.steps.some((step) => (step.number === 2 || step.number === 3) && step.isDone) ?? false;
      const requisiteId = "leader" in definition ? definition.leader : undefined;
      const leaderAvailable =
        requisiteId === undefined ||
        (quest?.requisites.some((requisite) => requisite.id === requisiteId && requisite.isDone) ??
          false) ||
        (requisiteId === "seiryuLeader" ? lastQuestStep >= 2 : lastQuestStep >= 48);
      const withinLevel = partyLevel >= definition.min && partyLevel <= definition.max;
      const status: ExpDnaEnemyViewModel["status"] = defeated
        ? "defeated"
        : withinLevel && leaderAvailable
          ? "available"
          : "locked";
      return {
        id: `dna-${definition.name.toLowerCase()}`,
        name: definition.name,
        partner: definition.partner,
        driAgent: definition.agent,
        level: definition.level,
        hp: definition.hp,
        exp: definition.exp,
        dvexp: definition.dvexp,
        bits: definition.bits,
        locationId: definition.locationId,
        minimumPartyLevel: definition.min,
        maximumPartyLevel: definition.max,
        status,
        efficiency: definition.exp / definition.hp,
      };
    }).sort((first, second) => {
      const order: Record<ExpDnaEnemyViewModel["status"], number> = {
        available: 0,
        locked: 1,
        defeated: 2,
      };
      return order[first.status] - order[second.status] || first.level - second.level;
    });
  }

  public static getEnemies(
    journal: Journal,
    currentMapId: string,
    previousMapId: string,
    seabedRoute: number | null,
    visitedMapIds: string[],
    scope: ExpGrindScope,
  ): ExpGrindEnemyViewModel[] {
    const effectiveCurrentMapId =
      currentMapId === "0600" || currentMapId === "0700" ? previousMapId : currentMapId;
    const allMapIds = MapRepository.getMapIdsWithWorldLocation();
    const mapIds =
      scope === "current"
        ? [effectiveCurrentMapId]
        : scope === "visited"
          ? [...new Set([effectiveCurrentMapId, ...visitedMapIds])]
          : allMapIds;
    const enemies = new Map<string, ExpGrindEnemyViewModel>();

    for (const mapId of mapIds) {
      if (!allMapIds.includes(mapId)) {
        continue;
      }

      const region = MapService.getRegionByMapId(mapId);
      const walking =
        region === "seabed"
          ? mapId === effectiveCurrentMapId
            ? MapService.getSeabedEnemies(seabedRoute)
            : []
          : LocationEncounterHelper.resolveWalkingIds(
              mapId,
              journal.mainQuest,
              mapId === effectiveCurrentMapId ? previousMapId : "",
            );
      const encounters: [string, string][] = [
        ...walking.map((id) => [id, region === "seabed" ? "seabed" : "walking"] as [string, string]),
        ...LocationEncounterHelper.resolveFishingIds(mapId, journal.sideQuests).map(
          (id) => [id, "fishing"] as [string, string],
        ),
        ...LocationEncounterHelper.resolveKickingTreeIds(mapId, journal.sideQuests).map(
          (id) => [id, "kickingTree"] as [string, string],
        ),
        ...MapService.getBoss(mapId, journal).map((id) => [id, "boss"] as [string, string]),
      ];

      for (const [id, source] of encounters) {
        const enemy = EnemyRepository.getEnemyById(id);
        const row = enemies.get(id) ?? {
          id,
          name: enemy.name,
          level: enemy.level,
          hp: enemy.hp,
          exp: enemy.exp ?? 0,
          dvexp: enemy.dvexp ?? 0,
          bits: enemy.bits ?? 0,
          efficiency: (enemy.exp ?? 0) / Math.max(enemy.hp, 1),
          maps: [],
          sources: [],
        };
        if (!row.maps.includes(mapId)) row.maps.push(mapId);
        if (!row.sources.includes(source)) row.sources.push(source);
        enemies.set(id, row);
      }
    }

    return [...enemies.values()].sort(
      (first, second) =>
        second.efficiency - first.efficiency ||
        second.exp - first.exp ||
        first.name.localeCompare(second.name),
    );
  }
}
