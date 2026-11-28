import type { CardInventory } from "@/state/models";
import { CardInventoryAssembler } from "@/memory/assemblers/card-inventory.assembler";
import { CardInventoryReader } from "@/memory/readers/card-inventory.reader";
import { AddressesRepository } from "@/memory/repositories/addresses.repository";
import type { MemorySnapshot } from "@/memory/snapshot/memory.snapshot";

export class CardInventoryProvider {
  public static get(snapshot: MemorySnapshot): CardInventory {
    const resource = CardInventoryReader.read(
      snapshot,
      AddressesRepository.getCardInventoryAddresses(),
    );
    return CardInventoryAssembler.assemble(resource);
  }
}
