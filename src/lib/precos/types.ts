export type PriceStore = "steam" | "gog" | "xbox" | "playstation" | "nintendo" | "app-store";

/** Preço numa loja brasileira, em centavos de real. */
export type StorePrice = {
  store: PriceStore;
  label: string;
  url: string;
  final: number;
  initial: number;
  discountPercent: number;
  free: boolean;
};

/** Identificadores do jogo em cada loja, tirados do IGDB. */
export type StoreIds = {
  steam: number | null;
  gog: string | null;
  gogUrl: string | null;
  xbox: string | null;
  playstation: string | null;
  nintendoUrl: string | null;
  appStore: string | null;
};
