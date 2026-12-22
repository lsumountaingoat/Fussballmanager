/** Reale Regionen der vier Ligaländer und Bausteine für erfundene Orte. Einwohner gerundet, in Tausend. */
import type { CountryKey } from '@fm/config';

export interface RegionSeed {
  readonly name: string;
  readonly population: number;
  readonly talent: number;
  /** Sprachregion für Orts- und Vereinsnamen, falls abweichend. */
  readonly style?: PlaceStyle;
}
export type PlaceStyle = 'en' | 'de' | 'chde' | 'chfr' | 'chit' | 'es';

export const REGIONS: Record<CountryKey, readonly RegionSeed[]> = {
  england: [
    { name: 'Greater London', population: 9000, talent: 1.2 }, { name: 'Südostengland', population: 9400, talent: 1 }, { name: 'Südwestengland', population: 5800, talent: 0.9 },
    { name: 'Ostengland', population: 6400, talent: 0.95 }, { name: 'East Midlands', population: 4900, talent: 1 }, { name: 'West Midlands', population: 6000, talent: 1.05 },
    { name: 'Yorkshire', population: 5500, talent: 1.05 }, { name: 'Nordwestengland', population: 7500, talent: 1.15 }, { name: 'Nordostengland', population: 2700, talent: 1 },
  ],
  germany: [
    { name: 'Nordrhein-Westfalen', population: 18000, talent: 1.15 }, { name: 'Bayern', population: 13200, talent: 1.05 }, { name: 'Baden-Württemberg', population: 11200, talent: 1.1 },
    { name: 'Niedersachsen', population: 8000, talent: 0.95 }, { name: 'Hessen', population: 6300, talent: 1 }, { name: 'Rheinland-Pfalz', population: 4100, talent: 0.95 }, { name: 'Sachsen', population: 4000, talent: 0.9 },
    { name: 'Berlin', population: 3700, talent: 1.15 }, { name: 'Schleswig-Holstein', population: 2900, talent: 0.9 }, { name: 'Brandenburg', population: 2500, talent: 0.85 }, { name: 'Sachsen-Anhalt', population: 2100, talent: 0.85 },
    { name: 'Thüringen', population: 2100, talent: 0.85 }, { name: 'Hamburg', population: 1900, talent: 1.1 }, { name: 'Mecklenburg-Vorpommern', population: 1600, talent: 0.85 }, { name: 'Saarland', population: 1000, talent: 0.95 }, { name: 'Bremen', population: 700, talent: 1 },
  ],
  switzerland: [
    { name: 'Zürich', population: 1600, talent: 1.15 }, { name: 'Bern', population: 1060, talent: 1.05 }, { name: 'Aargau', population: 720, talent: 1 }, { name: 'St. Gallen', population: 530, talent: 1 },
    { name: 'Luzern', population: 430, talent: 1 }, { name: 'Basel', population: 500, talent: 1.1 }, { name: 'Thurgau', population: 290, talent: 0.9 },
    { name: 'Waadt', population: 840, talent: 1.05, style: 'chfr' }, { name: 'Genf', population: 520, talent: 1.05, style: 'chfr' }, { name: 'Freiburg', population: 340, talent: 0.95, style: 'chfr' }, { name: 'Neuenburg', population: 180, talent: 0.95, style: 'chfr' },
    { name: 'Wallis', population: 360, talent: 0.95, style: 'chfr' }, { name: 'Tessin', population: 355, talent: 0.95, style: 'chit' },
  ],
  spain: [
    { name: 'Andalusien', population: 8600, talent: 1.1 }, { name: 'Katalonien', population: 8000, talent: 1.15 }, { name: 'Madrid', population: 7000, talent: 1.2 }, { name: 'Valencia', population: 5300, talent: 1.05 },
    { name: 'Galicien', population: 2700, talent: 0.95 }, { name: 'Kastilien und León', population: 2400, talent: 0.9 }, { name: 'Baskenland', population: 2200, talent: 1.2 }, { name: 'Kanarische Inseln', population: 2200, talent: 1 },
    { name: 'Kastilien-La Mancha', population: 2100, talent: 0.85 }, { name: 'Murcia', population: 1550, talent: 0.95 }, { name: 'Aragonien', population: 1350, talent: 0.95 }, { name: 'Balearen', population: 1200, talent: 0.95 },
    { name: 'Extremadura', population: 1050, talent: 0.85 }, { name: 'Asturien', population: 1000, talent: 1 }, { name: 'Navarra', population: 670, talent: 1.05 }, { name: 'Kantabrien', population: 590, talent: 0.95 }, { name: 'La Rioja', population: 320, talent: 0.9 },
  ],
};

const words = (text: string): readonly string[] => text.trim().split(/\s+/);

export const PLACE_PARTS: Record<PlaceStyle, { readonly start: readonly string[]; readonly end: readonly string[] }> = {
  en: {
    start: words('Alder Ashen Amber Barrow Bram Brindle Calder Carrow Copper Crane Dun Eller Elms Fallow Fern Gorse Granger Hazel Heron Holm Iron Kestrel Kings Lark Linden Marsh North Oaken Otter Pend Quarry Raven Rush Sedge Silver Stone Thistle Wether Willow Winter'),
    end: words('bridge bury combe dale field ford gate ham haven hurst leigh mere mouth port stead ton wick worth minster cliffe'),
  },
  de: {
    start: words('Ahorn Alten Birken Blau Brücken Buchen Dorn Eber Eichen Eisen Erlen Falken Fichten Fuchs Grau Greifen Hasel Hirsch Hohen Kalten Kiefern Kupfer Lauter Linden Mühlen Nebel Ober Ostern Otter Reiher Rot Salz Schwarzen Silber Sonnen Stein Tannen Ulmen Wald Weiden Wester Winter'),
    end: words('au bach beck berg born brunn burg dorf fels feld furt hafen hagen heim hofen kirchen moor rode stadt tal'),
  },
  chde: {
    start: words('Ahorn Arven Birch Brunn Eich Enzian Erlen Föhren Gams Hasel Hirz Lauben Linden Matt Nuss Ober Raben Reb See Stein Sunn Tann Wald Weid Wyss'),
    end: words('ikon ingen wil matt tal berg egg au bach acker rüti stetten hofen'),
  },
  chfr: {
    start: words('Beau Belle Champ Clair Cour Croix Fontaine Grand Haute Mont Pré Roche Val Vieux Aigue Bois'),
    end: words('mont villars lac rive val sapin pierre court vent bois marais combe'),
  },
  chit: {
    start: words('Castel Monte Ponte Riva Rocca Torre Val Villa Fonte Acqua'),
    end: words('chiara rossa verde bruna serena alta fredda lunga bianca vecchia'),
  },
  es: {
    start: words('Alma Arroyo Bosque Cala Campo Castro Cerro Costa Cruz Encina Fuente Laguna Loma Monte Olivo Pico Pinar Playa Puerto Rio Roble Roca Sierra Torre Valde Vega Villa Viña'),
    end: words('alba alta amarga blanca brava clara dorada escondida fría hermosa honda larga mora nueva negra plata real rubia serena seca sol umbría verde vieja'),
  },
};

/** Männliche Ortsbausteine: «Cerro Alto», aber «Loma Alta». */
export const MASCULINE_STARTS: ReadonlySet<string> = new Set(words('Arroyo Bosque Campo Castro Cerro Monte Olivo Pico Pinar Puerto Rio Roble Castel Ponte'));
const INVARIABLE = new Set(['plata']);
export const agree = (start: string, end: string): string => (MASCULINE_STARTS.has(start) && end.endsWith('a') && !INVARIABLE.has(end) ? `${end.slice(0, -1)}o` : end);
/** Französisch: «Beaulac», aber «Bellerive». */
const FEMININE_ENDS = new Set(['rive', 'pierre', 'combe']);
export const agreeFrench = (start: string, end: string): string => {
  const feminine = FEMININE_ENDS.has(end);
  if (start === 'Beau' || start === 'Belle') return feminine ? 'Belle' : 'Beau';
  if (start === 'Haute') return feminine ? 'Haute' : 'Haut';
  if (start === 'Grand') return feminine ? 'Grande' : 'Grand';
  return start;
};

/** {p} = Ort. Reihenfolge = Häufigkeit. */
export const CLUB_PATTERNS: Record<PlaceStyle, readonly string[]> = {
  en: ['{p} Town', '{p} United', '{p} City', '{p} Rovers', '{p} Athletic', '{p} Wanderers', '{p} County', '{p} FC', '{p} Rangers', '{p} Orient', '{p} Harriers', '{p} Victoria'],
  de: ['FC {p}', 'SV {p}', 'TSV {p}', 'VfL {p}', 'SC {p}', 'VfB {p}', 'Eintracht {p}', 'SpVgg {p}', 'Fortuna {p}', 'Union {p}', 'Viktoria {p}', 'TuS {p}', 'Germania {p}'],
  chde: ['FC {p}', 'SC {p}', 'FC {p}', 'SV {p}', 'BSC {p}', 'FC Concordia {p}'],
  chfr: ['FC {p}', 'Stade {p}', 'ES {p}', 'US {p}', 'Étoile {p}'],
  chit: ['FC {p}', 'AC {p}', 'US {p}'],
  es: ['CD {p}', 'UD {p}', 'CF {p}', 'Atlético {p}', 'SD {p}', 'Real {p}', 'Deportivo {p}', 'Sporting {p}', 'AD {p}', 'Unión {p}'],
};

export const STADIUM_PATTERNS: Record<PlaceStyle, readonly string[]> = {
  en: ['{w} Road', '{w} Park', '{w} Lane', 'The {w} Ground', '{w} Street Stadium', '{w} End'],
  de: ['Stadion am {w}', '{w}stadion', 'Arena {p}', 'Stadion {p}', '{w}-Kampfbahn'],
  chde: ['Stadion {w}', 'Sportanlage {w}', 'Arena {p}'],
  chfr: ['Stade du {w}', 'Stade de {p}'],
  chit: ['Stadio {w}', 'Stadio Comunale {p}'],
  es: ['Estadio {w}', 'Campo de {w}', 'Estadio Municipal de {p}', 'Nuevo {w}'],
};

export const STADIUM_WORDS: Record<PlaceStyle, readonly string[]> = {
  en: words('Harbour Station Mill Victoria Church Canal Meadow Foundry Priory Abbey Brewery Windmill Garrison Orchard Tannery Chapel Quay Racecourse Lockside Viaduct'),
  de: words('Mühlbach Bergblick Schlossberg Nordpark Stadtwald Südhang Kanal Zechen Bruch Lindenhain Wasserturm Ostufer Rosengarten Hafenbecken Waldrand'),
  chde: words('Allmend Breite Sonnenhalde Seefeld Gründli Schützenmatte Bleiche Lindenhof Talgut Neufeldli'),
  chfr: words('Marais Vignoble Château Moulin Lac Stand Bosquet'),
  chit: words('Lido Pineta Cornaredino Campagna Belvedere'),
  es: words('Las_Encinas El_Molino Los_Olmos La_Ribera El_Mirador Los_Naranjos La_Cantera Santa_Lucía El_Puente Las_Palmeras San_Telmo La_Estación').map((w) => w.replaceAll('_', ' ')),
};

export const CLUB_COLORS: ReadonlyArray<readonly [primary: string, secondary: string]> = [
  ['#c8102e', '#ffffff'], ['#0b3d91', '#ffffff'], ['#007a3d', '#ffffff'], ['#f2c200', '#111111'], ['#111111', '#ffffff'], ['#6c1d45', '#f3d27a'], ['#ff6a13', '#111111'], ['#00a3e0', '#ffffff'],
  ['#4b2e83', '#ffffff'], ['#8a1538', '#8ec3eb'], ['#0b3d91', '#f2c200'], ['#c8102e', '#111111'], ['#007a3d', '#f2c200'], ['#005f73', '#ffd6a5'], ['#b5121b', '#f2c200'], ['#1d3557', '#e63946'],
  ['#2a9d8f', '#ffffff'], ['#5a189a', '#ffb703'], ['#264653', '#e9c46a'], ['#9d0208', '#ffffff'],
];
