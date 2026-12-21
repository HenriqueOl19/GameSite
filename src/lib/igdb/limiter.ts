type Job = () => void;

/**
 * Limita quantas tarefas começam por segundo (janela deslizante de 1000 ms)
 * e quantas rodam ao mesmo tempo.
 */
export function createLimiter(opts: { perSecond: number; concurrency: number }) {
  const queue: Job[] = [];
  const starts: number[] = [];
  let active = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  function pump() {
    const now = Date.now();
    while (starts.length && now - starts[0] >= 1000) starts.shift();

    while (queue.length && active < opts.concurrency && starts.length < opts.perSecond) {
      starts.push(Date.now());
      active++;
      queue.shift()!();
    }

    if (queue.length && !timer && starts.length >= opts.perSecond) {
      const wait = Math.max(0, 1000 - (Date.now() - starts[0]));
      timer = setTimeout(() => {
        timer = null;
        pump();
      }, wait);
    }
  }

  return function limit<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      queue.push(() => {
        fn()
          .then(resolve, reject)
          .finally(() => {
            active--;
            pump();
          });
      });
      pump();
    });
  };
}
