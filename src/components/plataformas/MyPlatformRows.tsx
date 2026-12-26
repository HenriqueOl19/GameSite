"use client";

import { useEffect, useState } from "react";
import { PLATFORM_LABEL, platformSlug } from "@/lib/catalog/platforms";
import type { GameSummary, PlatformFamily } from "@/lib/catalog/types";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import { GameRow } from "../GameRow";

/** Quantas fileiras "Em alta no seu console" mostrar no máximo. */
const MAX_ROWS = 2;

function PlatformRow({ family }: { family: PlatformFamily }) {
  const [games, setGames] = useState<GameSummary[]>([]);
  useEffect(() => {
    let alive = true;
    fetch(`/api/em-alta?plataforma=${platformSlug(family)}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ games?: GameSummary[] }>) : null))
      .then((body) => alive && body?.games && setGames(body.games))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [family]);
  return <GameRow title={`Em alta no ${PLATFORM_LABEL[family]}`} games={games} />;
}

/** "Em alta no PlayStation" (etc.) para os consoles que a pessoa marcou. */
export function MyPlatformRows() {
  const mine = useMyPlatforms() ?? [];
  if (mine.length === 0) return null;
  return (
    <>
      {mine.slice(0, MAX_ROWS).map((family) => (
        <PlatformRow key={family} family={family} />
      ))}
    </>
  );
}
