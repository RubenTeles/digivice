import type { CardType } from "@/presentation/repositories/tables/raws/tcg/card.raw";

export interface CardAlbumItemViewModel {
  id: string;
  imageName: string;
  type: CardType;
  owned: number;
}

export interface CardAlbumBoosterViewModel {
  id: number;
  code: string;
  series: "A" | "B" | "R";
  nameKey: string;
  owned: number;
  total: number;
}

export interface CardAlbumViewModel {
  cards: CardAlbumItemViewModel[];
  boosters: CardAlbumBoosterViewModel[];
  ownedCards: number;
  totalCopies: number;
  completedBoosters: number;
}
