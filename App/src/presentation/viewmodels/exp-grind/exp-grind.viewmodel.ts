export type ExpGrindScope = "current" | "visited" | "all";
export type ExpGrindSource = "all" | "walking" | "fishing" | "kickingTree" | "boss" | "seabed";

export interface ExpGrindEnemyViewModel {
  id: string;
  name: string;
  level: number;
  hp: number;
  exp: number;
  dvexp: number;
  bits: number;
  efficiency: number;
  maps: string[];
  sources: string[];
}

export type ExpBattleStatus = "available" | "charismaExceeded" | "missingCharisma" | "missingTrophy";
export type ExpBattleKind = "digimon" | "card";

export interface ExpCharacterPartyMemberViewModel {
  enemyId: number;
  name: string;
  level: number;
  hp: number;
}

export interface ExpCharacterBattleViewModel {
  id: string;
  nameKey: string;
  source: "tamer" | "npc";
  locationId: string;
  battleId: string;
  kind: ExpBattleKind;
  tier: number;
  status: ExpBattleStatus;
  exp: number;
  dvexp: number;
  bits: number;
  totalHp: number;
  efficiency: number;
  party: ExpCharacterPartyMemberViewModel[];
  boosterId?: number;
  folderId?: string;
  charismaMin: number;
  charismaMax?: number;
  trophyRequired?: string;
  isCurrentMap: boolean;
  isVisitedMap: boolean;
}

export interface ExpDnaEnemyViewModel {
  id: string;
  name: string;
  partner: string;
  driAgent: string;
  level: number;
  hp: number;
  exp: number;
  dvexp: number;
  bits: number;
  locationId: string;
  minimumPartyLevel: number;
  maximumPartyLevel: number;
  status: "available" | "locked" | "defeated";
  efficiency: number;
}
