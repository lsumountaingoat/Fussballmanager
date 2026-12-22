import { game } from '../client.ts';
import { money } from '../ui/format.ts';
import { objectiveText, RISK } from '../ui/labels.ts';
import { Badge, Card, ClubLink, Loading, Meter, PageTitle, useView } from '../ui/kit.tsx';
import { useNav } from '../ui/kit.tsx';

const STATUS: Record<string, string> = { open: 'läuft', reached: 'erreicht', missed: 'verfehlt', active: 'läuft' };
const FACTOR: readonly (readonly [string, string])[] = [['place', 'Tabellenplatz'], ['form', 'Letzte Spiele'], ['fan', 'Fans'], ['finance', 'Finanzen'], ['trust', 'Skill «Vertrauen»']];

export function BoardPage() {
  const nav = useNav();
  const { data, error } = useView(() => game.board(), [nav.version]);
  if (!data) return <Loading error={error} />;
  const risk = RISK[data.risk]!;
  return (
    <>
      <PageTitle sub={<ClubLink club={data.club} />}>Vorstand</PageTitle>
      <Card className="mb-4">
        <p className="mb-3"><Badge tone={risk.tone}>{risk.label}</Badge></p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Meter value={data.board} label="Vertrauen des Vorstands" />
          <Meter value={data.fan} label="Vertrauen der Fans" />
        </div>
        {data.protectedMatchesLeft > 0 && <p className="mt-3 text-sm text-muted">Schutzzeit: noch {data.protectedMatchesLeft} Spiele. In dieser Zeit entlässt dich der Vorstand nicht.</p>}
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Saisonziele">
          <ul className="divide-y divide-line">{data.objectives.map((o, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-2"><span>{objectiveText(o.type, o.targetValue, money)}</span><Badge tone={o.status === 'reached' ? 'good' : o.status === 'missed' ? 'bad' : 'quiet'}>{STATUS[o.status] ?? o.status}</Badge></li>
          ))}</ul>
        </Card>
        <Card title="Was der Vorstand sieht">
          <ul className="list-disc space-y-1 pl-5 text-sm">{data.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
          <h3 className="mb-1 mt-4 text-sm font-bold text-muted">Einfluss auf das Vertrauen</h3>
          <ul className="divide-y divide-line text-sm">{FACTOR.map(([key, label]) => { const v = data.factors[key as keyof typeof data.factors]; return <li key={key} className="flex justify-between py-1.5"><span>{label}</span><span className={`num font-bold ${v > 0 ? 'text-primary' : v < 0 ? 'text-bad' : 'text-muted'}`}>{v > 0 ? '+' : ''}{v}</span></li>; })}</ul>
          <p className="mt-3 text-sm text-muted">Eine schlechte Phase allein führt nicht zur Entlassung. Es zählt das ganze Bild über mehrere Wochen.</p>
        </Card>
      </div>
    </>
  );
}
