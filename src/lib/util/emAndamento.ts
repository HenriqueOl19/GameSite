/**
 * Junta pedidos iguais que acontecem ao mesmo tempo: quem chega com a mesma chave enquanto o primeiro
 * ainda está em andamento recebe a mesma resposta. Quando termina (bem ou mal), a chave é liberada;
 * guardar por mais tempo fica com o cache de dados do Next.
 */
export function shareInFlight<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: (...args: A) => string) {
  const pending = new Map<string, Promise<R>>();
  return (...args: A): Promise<R> => {
    const k = key(...args);
    const running = pending.get(k);
    if (running) return running;
    const p = fn(...args).finally(() => pending.delete(k));
    pending.set(k, p);
    return p;
  };
}
