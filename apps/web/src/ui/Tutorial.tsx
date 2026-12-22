import { useState } from 'react';
import type { Route } from './kit.tsx';

interface Step { readonly title: string; readonly text: string; readonly route: Route; readonly open: string }

/** Die Einführung erklärt nur, wo etwas steht und wie man es bedient. Spielwerte kommen nie von hier. */
const STEPS: readonly Step[] = [
  { title: 'Dashboard', text: 'Hier siehst du auf einen Blick, was heute zählt: das nächste Spiel, die Tabelle, Verletzte, Nachrichten und die Lage der Kasse.', route: { name: 'dashboard' }, open: 'Dashboard öffnen' },
  { title: 'Kader', text: 'Alle Spieler deines Vereins mit Stärke, Form und Vertrag. Ein Tipp auf den Namen öffnet das Profil mit Werten, Zielen und Vertrag.', route: { name: 'squad' }, open: 'Kader öffnen' },
  { title: 'Taktik', text: 'Wähle Formation und Spielweise und stelle die Elf selbst auf. Wenn du nichts änderst, stellt der Assistent vor jedem Spiel auf.', route: { name: 'tactics' }, open: 'Taktik öffnen' },
  { title: 'Training', text: 'Lege fest, woran die Mannschaft in der Woche arbeitet. Unter «Verein» findest du das Training und die Teamchemie.', route: { name: 'training' }, open: 'Training öffnen' },
  { title: 'Transfers', text: 'Suche Spieler, mach Angebote, verhandle Verträge und leihe Spieler aus. Das Transferfenster ist im Sommer und im Winter offen.', route: { name: 'transfers' }, open: 'Transfers öffnen' },
  { title: 'Scouting', text: 'Scouts schauen Spieler im Ausland für dich an. Je besser der Bericht, desto enger wird die Spanne, in der ein Wert liegt.', route: { name: 'scouting' }, open: 'Scouting öffnen' },
  { title: 'Zeitsteuerung', text: 'Oben rechts läuft die Zeit: «Weiter» spielt Woche für Woche, «Tag» und «Woche» gehen in kleinen Schritten. Bei einem Spieltag, einer Verletzung oder einem Angebot hält die Zeit an.', route: { name: 'dashboard' }, open: 'Zum Dashboard' },
  { title: 'Spielsimulation', text: 'Am Spieltag siehst du eine Vorschau, dann spielst du live mit Wechseln und Zurufen oder lässt das Spiel direkt simulieren. Danach folgt der Bericht.', route: { name: 'match' }, open: 'Zum Spieltag' },
];

/** Optionale Einführung: überspringbar, jederzeit wieder aufrufbar. Kein Fenster, sondern eine Karte über dem Inhalt. */
export function Tutorial({ onGo, onClose }: { onGo: (route: Route) => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  const step = STEPS[i]!;
  const last = i === STEPS.length - 1;
  return (
    <section aria-label="Einführung" className="mx-auto mt-3 max-w-5xl rounded-2xl border border-primary/50 bg-surface p-4 md:mx-0">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Einführung · Schritt {i + 1} von {STEPS.length}</p>
          <h2 className="mt-1 text-xl font-extrabold">{step.title}</h2>
          <p className="mt-2">{step.text}</p>
        </div>
        <button className="btn btn-quiet min-h-11 shrink-0" onClick={onClose}>Überspringen</button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button className="btn btn-quiet min-h-11" disabled={i === 0} onClick={() => setI(i - 1)}>Vorheriger Schritt</button>
        <button className="btn min-h-11 border border-line" onClick={() => onGo(step.route)}>{step.open}</button>
        <button className="btn btn-primary ml-auto min-h-11" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? 'Fertig' : 'Weiter zum nächsten Schritt'}</button>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden>{STEPS.map((s, n) => <span key={s.title} className={`h-1.5 flex-1 rounded-full ${n <= i ? 'bg-primary' : 'bg-raised'}`} />)}</div>
    </section>
  );
}
