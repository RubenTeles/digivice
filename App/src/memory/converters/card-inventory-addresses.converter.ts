import type {
  CardInventoryAddresses,
  CardInventoryAddressesRaw,
} from "@/memory/addresses/card-inventory.addresses";
import { AddressValueConverter } from "@/memory/converters/address-value.converter";

export class CardInventoryAddressesConverter {
  public static convert(raw: CardInventoryAddressesRaw): CardInventoryAddresses {
    if (!Number.isSafeInteger(raw.totalCards) || raw.totalCards <= 0) {
      throw new Error(`Invalid total card count: ${raw.totalCards}.`);
    }

    return {
      start: AddressValueConverter.convert(raw.start),
      totalCards: raw.totalCards,
    };
  }
}
