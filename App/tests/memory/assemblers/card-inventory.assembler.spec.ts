import { describe, expect, it } from "vitest";
import { CardInventoryAssembler } from "@/memory/assemblers/card-inventory.assembler";

describe("CardInventoryAssembler", () => {
  it("maps non-zero quantities to card IDs 1000 through 1313", () => {
    const quantities = new Uint8Array(314);
    quantities[0] = 2;
    quantities[19] = 1;
    quantities[313] = 3;

    expect(CardInventoryAssembler.assemble({ quantities })).toEqual({
      cards: {
        "1000": 2,
        "1019": 1,
        "1313": 3,
      },
    });
  });
});
