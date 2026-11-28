import type { CardInventory } from "@/state/models";
import type { CardInventoryResource } from "@/memory/resources/card-inventory.resource";

const FirstCardId = 1000;

export class CardInventoryAssembler {
  public static assemble(resource: CardInventoryResource): CardInventory {
    const cards: Record<string, number> = {};

    resource.quantities.forEach((quantity, index) => {
      if (quantity > 0) {
        cards[String(FirstCardId + index)] = quantity;
      }
    });

    return { cards };
  }
}
