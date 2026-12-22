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

/** Assinaturas em que o jogo está incluso. */
export type Subscription = "game-pass" | "ps-plus";
export const SUBSCRIPTION_LABEL: Record<Subscription, string> = { "game-pass": "Game Pass", "ps-plus": "PS Plus Extra" };
