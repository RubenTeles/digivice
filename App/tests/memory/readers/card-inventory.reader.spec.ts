import { describe, expect, it } from "vitest";
import { CardInventoryReader } from "@/memory/readers/card-inventory.reader";
import { AddressesRepository } from "@/memory/repositories/addresses.repository";
import { MemorySnapshot } from "@/memory/snapshot/memory.snapshot";
import { FakeSnapshotBuilder } from "../../helpers/fake-snapshot.builder";

describe("CardInventoryReader", () => {
  it("reads the configured 314-byte inventory block", () => {
    const ram = new FakeSnapshotBuilder().build();
    const view = new Uint8Array(ram);
    view[0x000490d7] = 2;
    view[0x000490d7 + 313] = 4;

    const resource = CardInventoryReader.read(
      new MemorySnapshot(ram),
      AddressesRepository.getCardInventoryAddresses(),
    );

    expect(resource.quantities).toHaveLength(314);
    expect(resource.quantities[0]).toBe(2);
    expect(resource.quantities[313]).toBe(4);
  });
});
