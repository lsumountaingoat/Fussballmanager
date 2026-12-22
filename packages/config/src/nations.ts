/** NationConfig: echte Länder und ihre Talentstärke (Entscheidungen E-01 und B-06). */

export type ScoutingRegion = 'west_europe' | 'east_europe' | 'scandinavia' | 'south_america' | 'north_america' | 'africa' | 'asia';

export interface NationConfig {
  readonly key: string;
  readonly code: string;
  readonly name: string;
  readonly region: ScoutingRegion;
  /** Punkte der FIFA-Weltrangliste der Männer vom 7. Oktober 2026. */
  readonly fifaPoints: number;
  /** Breite des Spielerpools, 1 (klein) bis 5 (riesig). Eigene Einschätzung, keine offizielle Zahl. */
  readonly pool: 1 | 2 | 3 | 4 | 5;
}

export const NATIONS: readonly NationConfig[] = [
  { key: 'spain', code: 'ESP', name: 'Spanien', region: 'west_europe', fifaPoints: 2011.57, pool: 5 },
  { key: 'argentina', code: 'ARG', name: 'Argentinien', region: 'south_america', fifaPoints: 1972.80, pool: 5 },
  { key: 'france', code: 'FRA', name: 'Frankreich', region: 'west_europe', fifaPoints: 1958.86, pool: 5 },
  { key: 'england', code: 'ENG', name: 'England', region: 'west_europe', fifaPoints: 1925.59, pool: 5 },
  { key: 'portugal', code: 'POR', name: 'Portugal', region: 'west_europe', fifaPoints: 1807.69, pool: 4 },
  { key: 'brazil', code: 'BRA', name: 'Brasilien', region: 'south_america', fifaPoints: 1806.51, pool: 5 },
  { key: 'morocco', code: 'MAR', name: 'Marokko', region: 'africa', fifaPoints: 1805.34, pool: 3 },
  { key: 'belgium', code: 'BEL', name: 'Belgien', region: 'west_europe', fifaPoints: 1779.17, pool: 3 },
  { key: 'netherlands', code: 'NED', name: 'Niederlande', region: 'west_europe', fifaPoints: 1778.61, pool: 4 },
  { key: 'mexico', code: 'MEX', name: 'Mexiko', region: 'north_america', fifaPoints: 1738.48, pool: 4 },
  { key: 'colombia', code: 'COL', name: 'Kolumbien', region: 'south_america', fifaPoints: 1735.80, pool: 4 },
  { key: 'switzerland', code: 'SUI', name: 'Schweiz', region: 'west_europe', fifaPoints: 1725.39, pool: 2 },
  { key: 'germany', code: 'GER', name: 'Deutschland', region: 'west_europe', fifaPoints: 1717.52, pool: 5 },
  { key: 'croatia', code: 'CRO', name: 'Kroatien', region: 'east_europe', fifaPoints: 1714.74, pool: 3 },
  { key: 'italy', code: 'ITA', name: 'Italien', region: 'west_europe', fifaPoints: 1713.04, pool: 5 },
  { key: 'usa', code: 'USA', name: 'USA', region: 'north_america', fifaPoints: 1705.47, pool: 3 },
  { key: 'japan', code: 'JPN', name: 'Japan', region: 'asia', fifaPoints: 1684.75, pool: 3 },
  { key: 'senegal', code: 'SEN', name: 'Senegal', region: 'africa', fifaPoints: 1648.84, pool: 3 },
  { key: 'norway', code: 'NOR', name: 'Norwegen', region: 'scandinavia', fifaPoints: 1637.89, pool: 2 },
  { key: 'uruguay', code: 'URU', name: 'Uruguay', region: 'south_america', fifaPoints: 1635.54, pool: 3 },
  { key: 'denmark', code: 'DEN', name: 'Dänemark', region: 'scandinavia', fifaPoints: 1619.62, pool: 3 },
  { key: 'austria', code: 'AUT', name: 'Österreich', region: 'west_europe', fifaPoints: 1600.66, pool: 2 },
  { key: 'iran', code: 'IRN', name: 'Iran', region: 'asia', fifaPoints: 1597.31, pool: 2 },
  { key: 'ecuador', code: 'ECU', name: 'Ecuador', region: 'south_america', fifaPoints: 1587.07, pool: 3 },
  { key: 'egypt', code: 'EGY', name: 'Ägypten', region: 'africa', fifaPoints: 1585.86, pool: 3 },
  { key: 'australia', code: 'AUS', name: 'Australien', region: 'asia', fifaPoints: 1580.52, pool: 2 },
  { key: 'canada', code: 'CAN', name: 'Kanada', region: 'north_america', fifaPoints: 1575.31, pool: 2 },
  { key: 'algeria', code: 'ALG', name: 'Algerien', region: 'africa', fifaPoints: 1574.77, pool: 3 },
  { key: 'ivoryCoast', code: 'CIV', name: 'Elfenbeinküste', region: 'africa', fifaPoints: 1569.32, pool: 3 },
  { key: 'nigeria', code: 'NGA', name: 'Nigeria', region: 'africa', fifaPoints: 1567.97, pool: 4 },
  { key: 'turkey', code: 'TUR', name: 'Türkei', region: 'east_europe', fifaPoints: 1563.54, pool: 4 },
  { key: 'southKorea', code: 'KOR', name: 'Südkorea', region: 'asia', fifaPoints: 1562.49, pool: 3 },
  { key: 'paraguay', code: 'PAR', name: 'Paraguay', region: 'south_america', fifaPoints: 1552.30, pool: 2 },
  { key: 'sweden', code: 'SWE', name: 'Schweden', region: 'scandinavia', fifaPoints: 1543.80, pool: 3 },
  { key: 'russia', code: 'RUS', name: 'Russland', region: 'east_europe', fifaPoints: 1537.45, pool: 3 },
  { key: 'ukraine', code: 'UKR', name: 'Ukraine', region: 'east_europe', fifaPoints: 1535.27, pool: 3 },
  { key: 'poland', code: 'POL', name: 'Polen', region: 'east_europe', fifaPoints: 1514.58, pool: 3 },
  { key: 'hungary', code: 'HUN', name: 'Ungarn', region: 'east_europe', fifaPoints: 1511.24, pool: 2 },
  { key: 'wales', code: 'WAL', name: 'Wales', region: 'west_europe', fifaPoints: 1510.37, pool: 2 },
  { key: 'drCongo', code: 'COD', name: 'DR Kongo', region: 'africa', fifaPoints: 1506.37, pool: 3 },
  { key: 'greece', code: 'GRE', name: 'Griechenland', region: 'east_europe', fifaPoints: 1498.71, pool: 2 },
  { key: 'cameroon', code: 'CMR', name: 'Kamerun', region: 'africa', fifaPoints: 1485.30, pool: 3 },
  { key: 'scotland', code: 'SCO', name: 'Schottland', region: 'west_europe', fifaPoints: 1483.57, pool: 2 },
  { key: 'serbia', code: 'SRB', name: 'Serbien', region: 'east_europe', fifaPoints: 1482.24, pool: 3 },
  { key: 'slovakia', code: 'SVK', name: 'Slowakei', region: 'east_europe', fifaPoints: 1477.34, pool: 2 },
  { key: 'mali', code: 'MLI', name: 'Mali', region: 'africa', fifaPoints: 1474.14, pool: 3 },
  { key: 'venezuela', code: 'VEN', name: 'Venezuela', region: 'south_america', fifaPoints: 1465.87, pool: 2 },
  { key: 'chile', code: 'CHI', name: 'Chile', region: 'south_america', fifaPoints: 1458.97, pool: 2 },
  { key: 'czechia', code: 'CZE', name: 'Tschechien', region: 'east_europe', fifaPoints: 1457.12, pool: 2 },
  { key: 'slovenia', code: 'SVN', name: 'Slowenien', region: 'east_europe', fifaPoints: 1452.48, pool: 2 },
  { key: 'ireland', code: 'IRL', name: 'Irland', region: 'west_europe', fifaPoints: 1438.62, pool: 2 },
  { key: 'bosnia', code: 'BIH', name: 'Bosnien und Herzegowina', region: 'east_europe', fifaPoints: 1429.32, pool: 2 },
  { key: 'romania', code: 'ROU', name: 'Rumänien', region: 'east_europe', fifaPoints: 1428.88, pool: 2 },
  { key: 'albania', code: 'ALB', name: 'Albanien', region: 'east_europe', fifaPoints: 1375.78, pool: 2 },
  { key: 'ghana', code: 'GHA', name: 'Ghana', region: 'africa', fifaPoints: 1361.27, pool: 3 },
  { key: 'northMacedonia', code: 'MKD', name: 'Nordmazedonien', region: 'east_europe', fifaPoints: 1350.91, pool: 1 },
  { key: 'iceland', code: 'ISL', name: 'Island', region: 'scandinavia', fifaPoints: 1349.42, pool: 1 },
  { key: 'finland', code: 'FIN', name: 'Finnland', region: 'scandinavia', fifaPoints: 1340.73, pool: 1 },
  { key: 'kosovo', code: 'KOS', name: 'Kosovo', region: 'east_europe', fifaPoints: 1328.14, pool: 2 },
];

export const nationConfig = {
  nations: NATIONS,
  /** Talentindex 0-1 = Weltrangliste und Breite des Pools. Die Breite trennt z. B. Deutschland von der Schweiz. */
  talentIndex: { rankingWeight: 0.65, poolWeight: 0.35, minPoints: 1300, maxPoints: 2000 },
  /** Einfluss des Index auf den Anteil je Potenzialklasse: je höher die Klasse, desto stärker. */
  classExponent: { solid: 0.4, aboveAverage: 1, veryTalented: 1.8, exceptional: 2.5, generational: 3 },
  /** Grundwert im Faktor (base + index). Kleiner = grössere Unterschiede zwischen den Ländern. */
  classBase: 0.1,
  /** Häufigkeit ausserhalb des eigenen Landes je Poolgrösse 1-5, zusätzlich mal Talentindex. */
  originWeight: [1, 3, 9, 20, 28],
  academy: {
    /** Anteil der Jugendspieler, die nicht aus dem Land ihrer Akademie stammen. */
    foreignShare: 0.25,
    /** Gemessene mittlere Jahrgangsgrösse pro Verein, nur zum Normieren der Verteilung. */
    expectedIntakePerClub: 5.4,
  },
  /** Talente aus Ländern ohne Liga im Spiel. Sie wachsen dort auf und werden über Scouting-Regionen entdeckt. */
  abroad: {
    playersPerSeason: 400,
    /** Nur die besseren fallen Scouts überhaupt auf, deshalb mehr Anteile in den oberen Klassen. */
    selection: { solid: 1.4, aboveAverage: 2, veryTalented: 3, exceptional: 4, generational: 4 },
  },
} as const;
