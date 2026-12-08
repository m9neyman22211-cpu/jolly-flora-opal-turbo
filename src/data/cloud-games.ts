import catalog from "./cloud-games.json";

export type CloudGame = {
  name: string;
  key: string;
  cover: string;
  tags: string[];
};

export const cloudGames = catalog as CloudGame[];

const CLOUD_ORIGIN = "https://ghost-mathmulti.zeoghost.workers.dev";

export function cloudPlayUrl(key: string) {
  return `${CLOUD_ORIGIN}/?play=${encodeURIComponent(key)}`;
}
