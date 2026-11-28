import type { CardInventoryAddresses } from "@/memory/addresses/card-inventory.addresses";
import type { CardInventoryResource } from "@/memory/resources/card-inventory.resource";
import type { MemorySnapshot } from "@/memory/snapshot/memory.snapshot";

export class CardInventoryReader {
  public static read(
    snapshot: MemorySnapshot,
    addresses: CardInventoryAddresses,
  ): CardInventoryResource {
    return {
      quantities: snapshot.readBytes(addresses.start, addresses.totalCards),
    };
  }
}
