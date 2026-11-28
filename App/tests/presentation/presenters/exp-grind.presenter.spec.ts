import { describe, expect, it } from "vitest";
import { ExpGrindPresenter } from "@/presentation/presenters/exp-grind/exp-grind.presenter";
import { FieldCentralParkExpected } from "../../fixtures/snapshots/field-central-park.expected";

describe("ExpGrindPresenter", () => {
  it("includes the current map's available encounters and rewards", () => {
    const enemies = ExpGrindPresenter.getEnemies(
      FieldCentralParkExpected.journal,
      "021D",
      "1000",
      null,
      [],
      "current",
    );

    expect(enemies.length).toBeGreaterThan(0);
    expect(enemies.every((enemy) => enemy.exp >= 0 && enemy.hp > 0)).toBe(true);
    expect(enemies.every((enemy) => enemy.maps.includes("021D"))).toBe(true);
  });

  it("includes encounters from visited maps in visited scope", () => {
    const enemies = ExpGrindPresenter.getEnemies(
      FieldCentralParkExpected.journal,
      "0200",
      "1000",
      null,
      ["021D"],
      "visited",
    );

    expect(enemies.some((enemy) => enemy.maps.includes("021D"))).toBe(true);
  });

  it("provides available and upcoming tamer and story NPC battles with their status", () => {
    const battles = ExpGrindPresenter.getCharacterBattles(
      FieldCentralParkExpected,
      FieldCentralParkExpected.player.mapId,
      [],
    );
    const allBattles = [...battles.available, ...battles.upcoming];

    expect(allBattles.length).toBeGreaterThan(0);
    expect(allBattles.some((battle) => battle.source === "tamer")).toBe(true);
    expect(allBattles.some((battle) => battle.source === "npc")).toBe(true);
    expect(allBattles.some((battle) => battle.kind === "card")).toBe(true);
    expect(allBattles.some((battle) => battle.kind === "digimon")).toBe(true);
    expect(allBattles.every((battle) => battle.totalHp >= 0 && battle.efficiency >= 0)).toBe(true);
  });

  it("reports all DNA encounters and tracks completed DRI steps", () => {
    const state = structuredClone(FieldCentralParkExpected);
    const first = state.journal.driAgents.find((quest) => quest.id === "driAgentVeemon");
    if (!first) throw new Error("Missing DRI Veemon fixture.");
    first.steps.find((step) => step.number === 2)!.isDone = true;

    const dnaEnemies = ExpGrindPresenter.getDnaEnemies(state);

    expect(dnaEnemies).toHaveLength(8);
    expect(dnaEnemies.find((enemy) => enemy.name === "Paildramon")?.status).toBe("defeated");
    expect(dnaEnemies.every((enemy) => ["available", "locked", "defeated"].includes(enemy.status))).toBe(true);
  });
});
