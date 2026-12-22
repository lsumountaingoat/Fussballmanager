import { useState } from 'react';
import { game } from '../client.ts';
import { ABILITY, SKILL_CATEGORY, SKILL_STAGE } from '../ui/labels.ts';
import { Badge, Card, Loading, PageTitle, useNav, useView } from '../ui/kit.tsx';

const dateText = (d: string): string => `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;

export function SkillsPage() {
  const nav = useNav();
  const { data, error } = useView(() => game.skills());
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  if (!data) return <Loading error={error} />;
  const run = async (work: () => Promise<unknown>): Promise<void> => {
    setProblem(null); setDone(null);
    try { await work(); nav.bump(); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
  };
  return (
    <>
      <PageTitle sub={<span>Level {data.level}, {data.points} freie Skillpunkte, Reputation {data.reputation.toFixed(1)}</span>}>Skilltree</PageTitle>
      <Card className="mb-4">
        <div className="mb-1 flex justify-between text-sm"><span>Level {data.level}</span><span className="num">{data.xpIntoLevel} / {data.xpForNext} XP</span></div>
        <div className="h-2.5 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuemin={0} aria-valuemax={data.xpForNext} aria-valuenow={data.xpIntoLevel} aria-label="Fortschritt zum nächsten Level"><div className="h-full bg-info" style={{ width: `${Math.min(100, (data.xpIntoLevel / data.xpForNext) * 100)}%` }} /></div>
        <p className="mt-2 text-sm text-muted">XP kommen aus Spielen, Saisonergebnissen, Zielen und entwickelten Spielern. Sie bleiben dir auch ohne Verein.</p>
      </Card>
      {problem && <p role="alert" className="mb-3 rounded-lg bg-raised p-3 text-sm text-bad">{problem}</p>}
      {done && <p role="status" className="mb-3 rounded-lg bg-raised p-3 text-sm">{done}</p>}
      {data.abilities.length > 0 && (
        <Card title="Aktive Fähigkeiten" className="mb-4">
          <ul className="divide-y divide-line">{data.abilities.map((a) => (
            <li key={a.key} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0"><b>{ABILITY[a.key]!.name}</b> {a.active && <Badge tone="good">wirkt</Badge>}<p className="text-sm text-muted">{ABILITY[a.key]!.text}</p></div>
              <button className="btn btn-quiet min-h-11" disabled={a.readyOn !== null || !data.hasClub} onClick={() => void run(async () => { const r = await game.useAbility(a.key); setDone(r.message); })}>{a.readyOn ? `Bereit am ${dateText(a.readyOn)}` : 'Einsetzen'}</button>
            </li>))}</ul>
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {data.categories.map((c) => (
          <Card key={c.category} title={`${SKILL_CATEGORY[c.category]} (${c.unlockedStage}/5)`}>
            <ol className="space-y-2">{c.stages.map((s) => {
              const [name, text] = SKILL_STAGE[c.category]![s.stage - 1]!;
              return (
                <li key={s.stage} className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><p className={s.unlocked ? 'font-semibold' : ''}>{s.stage}. {name} {s.unlocked && <Badge tone="good">frei</Badge>}</p><p className="text-sm text-muted">{text}</p>{!s.unlocked && s.locked && <p className="text-xs text-muted">{s.locked}</p>}</div>
                  {!s.unlocked && <button className="btn btn-quiet min-h-11 shrink-0" disabled={s.locked !== null} onClick={() => void run(() => game.unlockSkill(c.category, s.stage))}>Für {s.cost} frei­schalten</button>}
                </li>);
            })}</ol>
          </Card>))}
      </div>
      {data.recentXp.length > 0 && <Card title="Letzte XP" className="mt-4"><ul className="divide-y divide-line text-sm">{data.recentXp.map((x, i) => <li key={i} className="flex justify-between py-1.5"><span>{dateText(x.date)}</span><span className="num">+{x.amount} XP</span></li>)}</ul></Card>}
    </>
  );
}
