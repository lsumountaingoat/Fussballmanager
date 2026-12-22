import type { InboxMessageRow } from '@fm/engine';
import type { SimulationContext } from './context.ts';

export interface NewMessage { readonly category: InboxMessageRow['category']; readonly sender: string; readonly subject: string; readonly body: string; readonly importance?: 1 | 2 | 3; readonly playerId?: number; readonly eventId?: number }

/** Legt eine Nachricht in die Inbox des Spielers. */
export function postMessage(sim: SimulationContext, message: NewMessage): void {
  // Ohne Verein bleibt nur die Post der Karriere.
  if (sim.userClubId === 0 && message.category !== 'career') return;
  sim.store.insert('inbox_message', {
    messageId: sim.store.nextId('inbox_message'), category: message.category, sender: message.sender, subject: message.subject, body: message.body, sentOn: sim.date, importance: message.importance ?? 1,
    eventId: message.eventId ?? null, playerId: message.playerId ?? null, clubId: sim.userClubId === 0 ? null : sim.userClubId, readOn: null,
  });
}
