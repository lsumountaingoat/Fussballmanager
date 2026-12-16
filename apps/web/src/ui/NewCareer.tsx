import { useState, type FormEvent } from 'react';
import { COUNTRIES, COUNTRY_START, LEAGUES, managerConfig, NATIONS, worldConfig, type CountryKey } from '@fm/config';
import type { CareerOptions, StartExperience, StartProfile } from '@fm/game';
import { EXPERIENCE, PROFILE } from './labels.ts';

const nations = [...NATIONS].sort((a, b) => a.name.localeCompare(b.name, 'de-CH'));
const countryName = (key: CountryKey): string => NATIONS.find((n) => n.key === key)!.name;
const randomSeed = (): string => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join('').toUpperCase();

export function NewCareer({ onStart, onBack, error }: { onStart: (career: CareerOptions) => void; onBack: () => void; error: string | null }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [age, setAge] = useState('38');
  const [nationality, setNationality] = useState('switzerland');
  const [profile, setProfile] = useState<StartProfile>('allrounder');
  const [experience, setExperience] = useState<StartExperience>('assistant');
  const [leagueKey, setLeagueKey] = useState('switzerland-2');
  const [seed, setSeed] = useState(randomSeed);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    onStart({ seed: seed.trim(), leagueKey, manager: { firstName, lastName, age: Number(age), nationality, profile, experience } });
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <button className="btn btn-quiet" onClick={onBack}>Zurück</button>
      <h1 className="mt-6 text-[30px] font-extrabold leading-tight sm:text-[38px]">Neue Karriere</h1>
      <form onSubmit={submit} className="mt-8 space-y-10">
        <fieldset>
          <legend className="text-xl font-bold">Wer bist du?</legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="mb-1 block text-sm text-muted">Vorname</span><input id="first-name" className="field" required maxLength={30} autoComplete="off" value={firstName} onChange={(e) => setFirstName(e.target.value)} /></label>
            <label className="block"><span className="mb-1 block text-sm text-muted">Nachname</span><input id="last-name" className="field" required maxLength={30} autoComplete="off" value={lastName} onChange={(e) => setLastName(e.target.value)} /></label>
            <label className="block"><span className="mb-1 block text-sm text-muted">Alter</span><input id="age" className="field num" type="number" inputMode="numeric" required min={25} max={70} value={age} onChange={(e) => setAge(e.target.value)} /></label>
            <label className="block"><span className="mb-1 block text-sm text-muted">Nationalität</span>
              <select id="nationality" className="field" value={nationality} onChange={(e) => setNationality(e.target.value)}>{nations.map((n) => <option key={n.key} value={n.key}>{n.name}</option>)}</select>
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-xl font-bold">Deine Stärke</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {managerConfig.startProfiles.map((key) => (
              <label key={key} className="choice"><input type="radio" name="profile" className="sr-only" checked={profile === key} onChange={() => setProfile(key)} /><span className="block font-bold">{PROFILE[key]!.title}</span><span className="text-sm text-muted">{PROFILE[key]!.effect}</span></label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-xl font-bold">Dein Weg hierher</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {(Object.keys(worldConfig.managerExperience) as StartExperience[]).map((key) => (
              <label key={key} className="choice"><input type="radio" name="experience" className="sr-only" checked={experience === key} onChange={() => setExperience(key)} /><span className="block font-bold">{EXPERIENCE[key]!.title}</span><span className="text-sm text-muted">{EXPERIENCE[key]!.effect}</span></label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-xl font-bold">Wo startest du?</legend>
          <p className="mt-1 text-sm text-muted">Du bekommst zufällig einen der schwächsten Vereine der gewählten Liga.</p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {COUNTRIES.map((country) => (
              <div key={country}>
                <h2 className="font-bold">{countryName(country)}</h2>
                <div className="mt-2 space-y-2">
                  {LEAGUES.filter((l) => l.country === country && l.selectableAtStart).map((l) => (
                    <label key={l.key} className="choice"><input type="radio" name="league" className="sr-only" checked={leagueKey === l.key} onChange={() => setLeagueKey(l.key)} /><span className="block font-bold">{COUNTRY_START[country].leagues[l.tier - 1]!.name}</span><span className="text-sm text-muted">{l.tier}. Liga, {l.clubs} Vereine</span></label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </fieldset>

        <details className="rounded-2xl border border-line px-4 py-1">
          <summary className="py-3 font-bold">Welt-Seed</summary>
          <label className="block pb-4"><span className="mb-2 block text-sm text-muted">Mit demselben Seed entsteht dieselbe Welt. So kannst du sie mit anderen teilen.</span><input id="seed" className="field" required maxLength={40} autoComplete="off" spellCheck={false} value={seed} onChange={(e) => setSeed(e.target.value)} /></label>
        </details>

        {error && <p role="alert" className="rounded-xl bg-danger/15 p-4 text-danger">{error}</p>}
        <button className="btn btn-primary w-full sm:w-auto" type="submit">Karriere starten</button>
      </form>
    </main>
  );
}
