import catalog from "./games.json";

export type Game = {
  id: number;
  name: string;
  cover: string;
  url: string;
  author?: string;
  tags: string[];
  featured: boolean;
};

export const games = catalog as Game[];
