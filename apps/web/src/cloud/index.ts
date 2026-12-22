import type { Cloud } from './backup.ts';

const url = import.meta.env['VITE_SUPABASE_URL'] as string | undefined;
const key = import.meta.env['VITE_SUPABASE_ANON_KEY'] as string | undefined;

/** Ohne URL und öffentlichen Schlüssel gibt es keine Cloud-Funktionen, das Spiel läuft trotzdem ganz. */
export const cloudConfigured = Boolean(url && key);

let instance: Promise<Cloud> | null = null;
/** Die Bibliothek wird erst geladen, wenn jemand die Cloud öffnet. */
export function getCloud(): Promise<Cloud> {
  instance ??= (async () => {
    const [{ createClient }, { Cloud: Impl }] = await Promise.all([import('@supabase/supabase-js'), import('./backup.ts')]);
    return new Impl(createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } }) as never);
  })();
  return instance;
}
