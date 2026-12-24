"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { signInWith } from "@/lib/browser/authClient";
import { fetchProfileConfig, saveShowList, type ProfileConfig } from "@/lib/browser/comunidade";
import { deleteConta, signOutConta, useConta } from "@/lib/browser/conta";
import { setFollowing, useFollows } from "@/lib/browser/seguir";
import { PROVIDER_LABEL } from "@/lib/conta/config";
import { Avatar } from "./Avatar";
import { ProviderIcon } from "./ProviderIcon";

const box = "mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6";

/** Link para o perfil público e a opção de mostrar a lista nele (desligada até a pessoa ligar). */
function ProfileSettings({ fallbackHandle }: { fallbackHandle?: string }) {
  const [config, setConfig] = useState<ProfileConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchProfileConfig().then((c) => alive && setConfig(c));
    return () => {
      alive = false;
    };
  }, []);

  const handle = config?.handle ?? fallbackHandle;
  const toggle = async (on: boolean) => {
    setBusy(true);
    setError(false);
    const next = await saveShowList(on);
    if (next) setConfig(next);
    else setError(true);
    setBusy(false);
  };

  return (
    <section className={box} aria-labelledby="conta-perfil">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="conta-perfil" className="font-display text-lg font-bold text-white">
          Perfil público
        </h2>
        {handle && (
          <Link href={`/u/${handle}`} className="ml-auto rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold text-zinc-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
            Meu perfil
          </Link>
        )}
      </div>
      <p className="mt-2 text-sm text-zinc-400">Seu perfil mostra seu nome curto, sua foto, suas avaliações e seus tópicos do fórum.</p>
      <label className="mt-4 flex items-center gap-3 text-sm text-zinc-200">
        <input
          type="checkbox"
          checked={config?.showList ?? false}
          disabled={!config || busy}
          onChange={(e) => void toggle(e.target.checked)}
          className="h-4 w-4 accent-cyan-400"
        />
        Mostrar minha lista no perfil público
      </label>
      <p className="mt-1 text-xs text-zinc-500">Ligado, qualquer pessoa vê quantos jogos você zerou, está jogando e deseja, e quais você zerou.</p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-rose-300">
          Não deu para salvar agora. Tente de novo.
        </p>
      )}
    </section>
  );
}

/** Conteúdo da página Minha conta (lê a sessão no navegador). */
/** Jogos seguidos (avisos de lançamento e de tópicos novos), com "Deixar de seguir". */
function FollowedGames() {
  const follows = useFollows();
  return (
    <section className={box} aria-labelledby="conta-seguidos">
      <h2 id="conta-seguidos" className="font-display text-lg font-bold text-white">
        Jogos que você segue
      </h2>
      <p className="mt-2 text-sm text-zinc-400">Você recebe um aviso no sininho quando eles lançam e quando alguém abre um tópico no fórum deles.</p>
      {follows === null ? (
        <p className="mt-4 text-sm text-zinc-500">Carregando…</p>
      ) : follows.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-400">
          Nenhum ainda. Use o botão “Seguir” na página de um jogo ou “Me avise” no{" "}
          <Link href="/lancamentos/calendario" className="underline hover:text-white">calendário de lançamentos</Link>.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-white/5">
          {follows.map((g) => (
            <li key={g.slug} className="flex items-center gap-3 py-2">
              {g.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={g.coverUrl} alt="" className="h-12 w-9 rounded object-cover" loading="lazy" />
              ) : (
                <span aria-hidden="true" className="h-12 w-9 rounded bg-white/10" />
              )}
              <Link href={`/jogo/${g.slug}`} className="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-100 hover:text-white">
                {g.name}
              </Link>
              <button
                type="button"
                onClick={() => void setFollowing(g, false)}
                aria-label={`Deixar de seguir ${g.name}`}
                className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                Deixar de seguir
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ContaPanel() {
  const conta = useConta();
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  if (deleted) {
    return (
      <p role="status" className={`${box} text-zinc-200`}>
        Sua conta e os jogos dela foram excluídos.
      </p>
    );
  }
  if (conta.status === "loading") {
    return <div role="status" aria-label="Carregando sua conta" className="mt-6 h-40 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />;
  }
  if (conta.status === "off") {
    return <p className={`${box} text-zinc-300`}>As contas ainda não estão disponíveis no site. Sua lista continua salva neste navegador.</p>;
  }
  if (conta.status === "anon") {
    return (
      <section className={box} aria-labelledby="conta-entrar">
        <h2 id="conta-entrar" className="font-display text-xl font-bold text-white">
          Entre para levar sua lista para qualquer aparelho
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          A Minha lista, a lista de desejos, os preços-alvo e os vistos recentemente ficam guardados na sua conta. O que já está neste
          navegador entra junto no primeiro login.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {conta.providers.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void signInWith(p)}
              className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 py-2 text-sm font-bold text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              <ProviderIcon provider={p} className="h-5 w-5" />
              Entrar com {PROVIDER_LABEL[p]}
            </button>
          ))}
        </div>
      </section>
    );
  }

  const { user } = conta;
  const remove = async () => {
    if (!window.confirm("Excluir sua conta? A lista, a lista de desejos e os vistos guardados nela serão apagados para sempre.")) return;
    setBusy(true);
    setError(false);
    try {
      await deleteConta();
      setDeleted(true);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className={`${box} flex flex-wrap items-center gap-4`} aria-label="Seus dados">
        <Avatar name={user.name} image={user.image} size="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-bold text-white">{user.name}</p>
          <p className="text-sm text-zinc-400">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void signOutConta()}
          className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold text-zinc-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Sair
        </button>
      </section>
      <ProfileSettings fallbackHandle={user.handle} />
      <FollowedGames />
      <section className={box} aria-labelledby="conta-guardado">
        <h2 id="conta-guardado" className="font-display text-lg font-bold text-white">
          O que fica na sua conta
        </h2>
        <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-zinc-300">
          <li>
            A <Link href="/minha-lista" className="underline hover:text-white">Minha lista</Link>, com a lista de desejos e os preços-alvo
          </li>
          <li>Os jogos vistos recentemente</li>
          <li>Os jogos que você segue e seus avisos (os avisos somem depois de 90 dias)</li>
          <li>Seu nome, e-mail e foto, vindos {conta.providers.map((p) => `do ${PROVIDER_LABEL[p]}`).join(" ou ")}</li>
        </ul>
        <p className="mt-3 text-xs text-zinc-500">
          Ao sair, a cópia deste navegador é apagada. <Link href="/privacidade" className="underline hover:text-zinc-300">Privacidade</Link>
        </p>
      </section>
      <section className={`${box} border-rose-400/20`} aria-labelledby="conta-excluir">
        <h2 id="conta-excluir" className="font-display text-lg font-bold text-rose-100">
          Excluir conta
        </h2>
        <p className="mt-2 text-sm text-zinc-400">Apaga sua conta e tudo que está guardado nela. Não dá para desfazer.</p>
        <button
          type="button"
          onClick={() => void remove()}
          disabled={busy}
          className="mt-4 rounded-full border border-rose-400/50 bg-rose-500/15 px-4 py-1.5 text-sm font-bold text-rose-100 hover:bg-rose-500/25 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Excluir minha conta
        </button>
        {error && (
          <p role="alert" className="mt-3 text-sm text-rose-300">
            Não foi possível excluir agora. Tente de novo.
          </p>
        )}
      </section>
    </>
  );
}
