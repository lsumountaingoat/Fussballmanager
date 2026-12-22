import type { GameApi, Request, Response } from './worker/protocol.ts';

export class GameError extends Error {
  readonly expected: boolean;
  constructor(message: string, expected: boolean) {
    super(message);
    this.expected = expected;
  }
}

type AsyncApi = { [M in keyof GameApi]: (...args: Parameters<GameApi[M]>) => Promise<ReturnType<GameApi[M]>> };

// Für Tests lässt sich ein Speichermodus erzwingen: ?speicher=snapshot
const forced = new URLSearchParams(location.search).get('speicher') ?? '';
const worker = new Worker(new URL('./worker/game.worker.ts', import.meta.url), { type: 'module', name: forced });

const waiting = new Map<number, { resolve: (value: never) => void; reject: (error: Error) => void }>();
const listeners = new Set<(text: string) => void>();
let nextId = 1;

worker.addEventListener('message', (event: MessageEvent<Response>) => {
  const message = event.data;
  if ('progress' in message) {
    for (const listener of listeners) listener(message.progress);
    return;
  }
  const entry = waiting.get(message.id);
  waiting.delete(message.id);
  if (message.ok) entry?.resolve(message.result as never);
  else entry?.reject(new GameError(message.message, message.expected));
});
worker.addEventListener('error', (event) => {
  const error = new GameError(event.message || 'Die Simulation konnte nicht gestartet werden.', false);
  for (const entry of waiting.values()) entry.reject(error);
  waiting.clear();
});

export const onProgress = (listener: (text: string) => void): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Ruft die Simulation im Hintergrund auf. Die Oberfläche rechnet selbst keine Spielwerte. */
export const game = new Proxy({} as AsyncApi, {
  get: (_, method: keyof GameApi) => (...args: unknown[]) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, method, args } as Request);
    }),
});
