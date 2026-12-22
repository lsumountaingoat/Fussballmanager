import { useState } from 'react';
import type { MessageView } from '@fm/game';
import { game } from '../client.ts';
import { date } from '../ui/format.ts';
import { MESSAGE_CATEGORY } from '../ui/labels.ts';
import { Badge, Card, Loading, PageTitle, Tabs, useNav, useView } from '../ui/kit.tsx';

const FILTERS = [['all', 'Alle'], ['decisions', 'Entscheidungen'], ['players', 'Spieler'], ['media', 'Medien'], ['match_reports', 'Spielberichte'], ['board', 'Vorstand']] as const;

function EventBlock({ event, onAnswer }: { event: NonNullable<MessageView['event']>; onAnswer: (key: string) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (event.status === 'open') {
    return (
      <div className="mt-3 space-y-2">
        <p className="text-sm font-bold">{event.deadline ? `Antwort bis ${date(event.deadline)}` : 'Deine Antwort'}</p>
        {event.options.map((o) => (
          <button key={o.key} className="btn btn-quiet min-h-11 w-full justify-start text-left" disabled={busy}
            onClick={() => { setBusy(true); setProblem(null); onAnswer(o.key).catch((e: unknown) => setProblem(e instanceof Error ? e.message : 'Das hat nicht geklappt.')).finally(() => setBusy(false)); }}>{o.label}</button>
        ))}
        {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}
      </div>
    );
  }
  return (
    <div className="mt-3 rounded-xl bg-bg p-3 text-sm">
      <p className="font-bold">{event.chosen ? `Deine Antwort: ${event.chosen}` : 'Zur Kenntnis genommen'}</p>
      {event.note && <p className="mt-1 text-muted">{event.note}</p>}
      {event.result.length > 0 && <ul className="mt-1 list-disc pl-5">{event.result.map((l) => <li key={l}>{l}</li>)}</ul>}
    </div>
  );
}

export function Inbox() {
  const nav = useNav();
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all');
  const [open, setOpen] = useState<number | null>(null);
  const { data, error } = useView(() => game.inbox());
  if (!data) return <Loading error={error} />;
  const shown = data.filter((m) => filter === 'all' || (filter === 'decisions' ? m.event?.status === 'open' : m.category === filter));
  const unread = data.filter((m) => !m.read).length;
  const read = async (id: number): Promise<void> => { setOpen(open === id ? null : id); await game.markRead([id]); nav.bump(); };
  return (
    <>
      <PageTitle sub={unread === 0 ? 'Alles gelesen' : `${unread} ungelesen`} action={unread > 0 ? <button className="btn btn-quiet" onClick={() => void game.markRead('all').then(nav.bump)}>Alle als gelesen markieren</button> : undefined}>Inbox</PageTitle>
      <Tabs label="Kategorie" tabs={FILTERS} value={filter} onChange={setFilter} />
      {shown.length === 0 ? <Card><p className="text-muted">Keine Nachrichten in dieser Kategorie.</p></Card> : (
        <ul className="space-y-2">{shown.map((m) => (
          <li key={m.messageId}><div className="rounded-2xl bg-surface">
            <button className="flex w-full items-start gap-3 p-4 text-left" aria-expanded={open === m.messageId} onClick={() => void read(m.messageId)}>
              <span aria-hidden className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${m.read ? 'bg-transparent' : 'bg-primary'}`} />
              <span className="min-w-0 flex-1"><span className={`block leading-snug ${m.read ? '' : 'font-extrabold'}`}>{m.subject}</span><span className="block text-sm text-muted">{m.sender}, {date(m.date)}</span></span>
              <span className="flex gap-1">{m.importance >= 2 && <Badge tone="warn">wichtig</Badge>}<Badge>{MESSAGE_CATEGORY[m.category]}</Badge></span>
            </button>
            {open === m.messageId && (
              <div className="border-t border-line px-4 pb-4 pt-3"><p>{m.body}</p>
                {m.event && <EventBlock event={m.event} onAnswer={async (key) => { await game.answerEvent(m.event!.eventId, key); nav.bump(); }} />}{m.playerId !== null && <button className="btn btn-quiet mt-3" onClick={() => nav.go({ name: 'player', id: m.playerId! })}>Zum Spielerprofil</button>}</div>
            )}
          </div></li>
        ))}</ul>
      )}
    </>
  );
}
