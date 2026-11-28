import { describe, expect, it } from "vitest";
import { CardAlbumPresenter } from "@/presentation/presenters/card-album/card-album.presenter";

describe("CardAlbumPresenter", () => {
  it("summarizes owned cards and booster completion from the inventory", () => {
    const viewModel = CardAlbumPresenter.getViewModel({
      cards: {
        "1000": 2,
      },
    });

    expect(viewModel.cards).toHaveLength(314);
    expect(viewModel.ownedCards).toBe(1);
    expect(viewModel.totalCopies).toBe(2);
    expect(viewModel.cards.find((card) => card.id === "1000")?.owned).toBe(2);
    expect(viewModel.boosters.length).toBeGreaterThan(0);
    expect(viewModel.boosters.every((booster) => booster.total >= booster.owned)).toBe(true);
  });
});
