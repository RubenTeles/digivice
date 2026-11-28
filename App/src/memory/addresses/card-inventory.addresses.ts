import type { AddressValueRaw } from "@/memory/addresses/address-value.raw";

export interface CardInventoryAddressesRaw {
  start: AddressValueRaw;
  totalCards: number;
}

export interface CardInventoryAddresses {
  start: number;
  totalCards: number;
}
