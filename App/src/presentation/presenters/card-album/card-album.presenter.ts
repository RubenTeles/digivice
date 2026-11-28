import type { CardInventory } from "@/state/models";
import { BoosterRepository } from "@/presentation/repositories/booster.repository";
import { CardRepository } from "@/presentation/repositories/card.repository";
import type {
  CardAlbumBoosterViewModel,
  CardAlbumViewModel,
} from "@/presentation/viewmodels/card-album/card-album.viewmodel";

export class CardAlbumPresenter {
  private static getBoosterSeries(id: number): "A" | "B" | "R" {
    if (id >= 521 && id <= 535) return "A";
    if (id >= 516 && id <= 520) return "R";
    return "B";
  }

  private static getBoosterCode(id: number): string {
    if (id >= 521 && id <= 535) return `${String(id - 520).padStart(2, "0")}a`;
    if (id >= 516 && id <= 520) return `R-${String(id - 515).padStart(2, "0")}`;
    if (id >= 501 && id <= 515) return `${id - 500}b`;
    return String(id);
  }

  public static getViewModel(inventory: CardInventory): CardAlbumViewModel {
    const cards = Object.entries(CardRepository.getCardTable())
      .sort(([first], [second]) => Number(first) - Number(second))
      .map(([id, card]) => ({
        id,
        imageName: card.imageName,
        type: card.type,
        owned: inventory.cards[id] ?? 0,
      }));
    const seriesOrder = { A: 0, B: 1, R: 2 } as const;
    const boosters: CardAlbumBoosterViewModel[] = BoosterRepository.getIds()
      .map(Number)
      .sort(
        (first, second) =>
          seriesOrder[this.getBoosterSeries(first)] - seriesOrder[this.getBoosterSeries(second)] ||
          first - second,
      )
      .map((id) => {
        const cardIds = BoosterRepository.getCardIdsByBoosterId(id);
        return {
          id,
          code: this.getBoosterCode(id),
          series: this.getBoosterSeries(id),
          nameKey: `boosters.${id}.name`,
          total: cardIds.length,
          owned: cardIds.filter((cardId) => (inventory.cards[String(cardId)] ?? 0) > 0).length,
        };
      });

    return {
      cards,
      boosters,
      ownedCards: cards.filter((card) => card.owned > 0).length,
      totalCopies: cards.reduce((total, card) => total + card.owned, 0),
      completedBoosters: boosters.filter(
        (booster) => booster.total > 0 && booster.owned === booster.total,
      ).length,
    };
  }
}
