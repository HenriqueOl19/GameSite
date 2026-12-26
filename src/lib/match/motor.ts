import type { GameSummary } from "@/lib/catalog/types";

export type MatchAction = "quero" | "zerei" | "pular";
export type Weights = Record<string, number>;
export type Archetype = { key: string; name: string; description: string; emoji: string };
export type PlayerProfile = { archetype: Archetype; top: { genre: string; percent: number }[] };

/** Quantas cartas até mostrar o perfil de jogador pela primeira vez. */
export const RESULT_AT = 15;
/** Chance de mostrar um gênero diferente do favorito, para não ficar só no mesmo. */
const EXPLORE = 0.2;
const POINTS: Record<MatchAction, number> = { quero: 2, zerei: 2, pular: -1 };
/** Fatia mínima de um grupo de gêneros para virar o arquétipo. */
const ARCHETYPE_MIN = 0.35;

export function learn(weights: Weights, game: GameSummary, action: MatchAction): Weights {
  const next = { ...weights };
  for (const genre of game.genres) next[genre] = (next[genre] ?? 0) + POINTS[action];
  return next;
}

const favorite = (weights: Weights): string | null => {
  let best: string | null = null;
  for (const [genre, w] of Object.entries(weights)) if (w > 0 && (best === null || w > weights[best])) best = genre;
  return best;
};

/** A próxima carta: a que mais combina com o gosto até aqui (com um pouco de acaso), às vezes uma fora do favorito. */
export function nextCard(deck: GameSummary[], seen: Set<string>, weights: Weights, rand: () => number = Math.random): GameSummary | null {
  const left = deck.filter((g) => !seen.has(g.slug));
  if (left.length === 0) return null;
  const fav = favorite(weights);
  if (fav && rand() < EXPLORE) {
    const others = left.filter((g) => !g.genres.includes(fav));
    if (others.length > 0) return others[Math.floor(rand() * others.length)];
  }
  let best = left[0];
  let bestScore = -Infinity;
  for (const g of left) {
    const taste = g.genres.reduce((sum, genre) => sum + (weights[genre] ?? 0), 0);
    const score = taste + (g.rating ?? 70) / 100 + rand() * 0.3;
    if (score > bestScore) {
      best = g;
      bestScore = score;
    }
  }
  return best;
}

const FAMILY: Record<string, string> = {
  RPG: "rpg",
  Aventura: "aventura",
  "Point-and-click": "mente",
  "Quebra-cabeça": "mente",
  Tiro: "tiro",
  Plataforma: "plataforma",
  Indie: "indie",
  Estratégia: "estrategia",
  "Estratégia por turnos": "estrategia",
  "Estratégia em tempo real": "estrategia",
  Tático: "estrategia",
  MOBA: "estrategia",
  "Cartas e tabuleiro": "estrategia",
  Luta: "combate",
  "Hack and slash / Beat 'em up": "combate",
  Corrida: "competidor",
  Esporte: "competidor",
  Simulador: "construtor",
  "Visual novel": "leitor",
  Arcade: "arcade",
  Música: "arcade",
  Pinball: "arcade",
};

const ARCHETYPE_LIST: Archetype[] = [
  { key: "rpg", name: "Herói de RPG", emoji: "🗡️", description: "Você gosta de ver o personagem crescer e de se perder em histórias longas, cheias de escolhas." },
  { key: "aventura", name: "Explorador", emoji: "🧭", description: "Mundos para descobrir, segredos em cada canto e uma boa jornada: é isso que te move." },
  { key: "mente", name: "Mente afiada", emoji: "🧩", description: "Você curte parar, pensar e sentir aquele estalo quando o enigma se resolve." },
  { key: "tiro", name: "Mira certeira", emoji: "🎯", description: "Reflexo rápido, ação sem pausa e a satisfação de acertar o alvo." },
  { key: "plataforma", name: "Pulo perfeito", emoji: "🍄", description: "Precisão, ritmo e fases desenhadas com carinho: cada salto conta." },
  { key: "indie", name: "Caçador de joias indie", emoji: "💎", description: "Você garimpa ideias novas e estúdios pequenos com muita personalidade." },
  { key: "estrategia", name: "Estrategista", emoji: "♟️", description: "Planejar, prever o próximo passo e ver o plano dar certo é o seu prazer." },
  { key: "combate", name: "Mestre do combate", emoji: "🥊", description: "Combos, golpes no tempo certo e lutas que pedem técnica." },
  { key: "competidor", name: "Competidor nato", emoji: "🏁", description: "Velocidade, placar e a vontade de bater o próprio recorde." },
  { key: "construtor", name: "Construtor paciente", emoji: "🏗️", description: "Você gosta de criar, administrar e ver as coisas crescerem com calma." },
  { key: "leitor", name: "Leitor de histórias", emoji: "📖", description: "Para você, um bom roteiro e personagens marcantes valem mais que tudo." },
  { key: "arcade", name: "Alma de fliperama", emoji: "🕹️", description: "Partidas rápidas, ritmo e aquele 'só mais uma' que nunca é a última." },
  { key: "ecletico", name: "Jogador eclético", emoji: "🎲", description: "Você joga de tudo um pouco e não tem medo de mudar de estilo." },
];

export const ARCHETYPES: Record<string, Archetype> = Object.fromEntries(ARCHETYPE_LIST.map((a) => [a.key, a]));

/** Perfil de jogador a partir dos jogos curtidos: arquétipo e os 3 gêneros que mais aparecem. */
export function playerProfile(liked: GameSummary[]): PlayerProfile {
  const counts = new Map<string, number>();
  const families = new Map<string, number>();
  let total = 0;
  for (const game of liked) {
    for (const genre of game.genres) {
      counts.set(genre, (counts.get(genre) ?? 0) + 1);
      const family = FAMILY[genre];
      if (family) families.set(family, (families.get(family) ?? 0) + 1);
      total++;
    }
  }
  const top = [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
    .slice(0, 3)
    .map(([genre, n]) => ({ genre, percent: Math.round((n / total) * 100) }));
  const [bestFamily, bestCount] = [...families].sort((a, b) => b[1] - a[1])[0] ?? ["ecletico", 0];
  const archetype = total > 0 && bestCount / total >= ARCHETYPE_MIN ? ARCHETYPES[bestFamily] : ARCHETYPES.ecletico;
  return { archetype, top };
}
