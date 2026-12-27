"use client";

import Image from "next/image";
import Link from "next/link";
import { useGosto } from "@/lib/browser/gosto";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { getStyle } from "@/lib/catalog/styles";
import { PlatformIcon } from "../PlatformIcon";

const chip = "pixel-corners border px-3 py-1 text-sm font-semibold";
const names = (slugs: string[]) => slugs.map((s) => getStyle(s)?.name).filter((n): n is string => !!n);

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[9rem_1fr] sm:items-start">
      <dt className="pt-1 text-sm text-zinc-400">{label}</dt>
      <dd className="flex flex-wrap gap-2">{children}</dd>
    </div>
  );
}

/** "Meu gosto" no próprio perfil: consoles, estilos e jogos amados (só a pessoa vê). */
export function MyTaste({ handle }: { handle: string }) {
  const gosto = useGosto();
  const platforms = useMyPlatforms();
  if (gosto === null || platforms === null) return null;
  const edit = `/comecar?voltar=${encodeURIComponent(`/u/${handle}`)}`;
  const liked = names(gosto.gosta);
  const avoided = names(gosto.evita);
  const empty = platforms.length === 0 && liked.length === 0 && avoided.length === 0 && gosto.amados.length === 0;

  return (
    <section aria-labelledby="perfil-gosto" className="panel p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="perfil-gosto" className="font-menu text-lg font-semibold text-white">
          Meu gosto
        </h2>
        <span className="text-xs text-zinc-500">Só você vê. É o que guia as sugestões do site.</span>
      </div>
      {empty ? (
        <div className="mt-3">
          <p className="text-sm text-zinc-300">Conte em quais consoles você joga, que estilos curte e quais jogos já amou.</p>
          <Link href={edit} className="mt-3 inline-block bg-brand-gradient rounded-full px-5 py-2 text-sm font-bold text-zinc-950 hover:opacity-90">
            Configurar meu gosto
          </Link>
        </div>
      ) : (
        <>
          <dl className="mt-4 space-y-3">
            {platforms.length > 0 && (
              <Row label="Consoles">
                {platforms.map((f) => (
                  <span key={f} className={`${chip} flex items-center gap-1.5 border-white/15 bg-white/5 text-zinc-100`}>
                    <PlatformIcon family={f} className="h-4 w-4" />
                    {PLATFORM_LABEL[f]}
                  </span>
                ))}
              </Row>
            )}
            {liked.length > 0 && (
              <Row label="Curte">
                {liked.map((n) => (
                  <span key={n} className={`${chip} border-emerald-400/50 bg-emerald-400/10 text-emerald-100`}>
                    {n}
                  </span>
                ))}
              </Row>
            )}
            {avoided.length > 0 && (
              <Row label="Dispensa">
                {avoided.map((n) => (
                  <span key={n} className={`${chip} border-rose-400/50 bg-rose-500/10 text-rose-100`}>
                    {n}
                  </span>
                ))}
              </Row>
            )}
            {gosto.amados.length > 0 && (
              <Row label="Jogos que amou">
                {gosto.amados.map((g) => (
                  <Link
                    key={g.id}
                    href={`/jogo/${g.slug}`}
                    aria-label={g.name}
                    title={g.name}
                    className="pixel-corners relative block h-20 w-14 overflow-hidden bg-zinc-800 focus-visible:outline-2 focus-visible:outline-cyan-300"
                  >
                    {g.coverUrl ? (
                      <Image src={g.coverUrl} alt="" fill sizes="56px" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-end p-1 text-[10px] leading-tight text-zinc-300">{g.name}</span>
                    )}
                  </Link>
                ))}
              </Row>
            )}
          </dl>
          <Link href={edit} className="mt-4 inline-block text-sm font-semibold text-cyan-300 hover:text-cyan-200">
            Editar meu gosto
          </Link>
        </>
      )}
    </section>
  );
}
