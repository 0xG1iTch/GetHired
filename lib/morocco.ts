// UX-97: Morocco as a net of points, and where our cities are on it. No border is drawn: the net covers the 12 regions of lib/cities.ts.
// The outline comes from Natural Earth (1:50m, public domain), the positions are rounded to about 1 km. One degree is 40 units.
export const MAP = { width: 580, height: 620, step: 11, rowHeight: 9.5263 } as const;
/** For each row of the net, where it starts and ends: first, last, first, last… Odd rows are half a step to the right. */
const rows: readonly (readonly number[])[] = [[],[],[37,38],[36,38],[36,46],[35,48],[35,49],[34,49],[34,49],[33,49],[32,49],[30,49],[29,50],[27,49],[27,50],[26,51],[26,51],[25,45],[25,45],[24,42],[24,43],[24,43],[24,42],[24,40],[25,39],[24,38],[25,37],[23,33],[23,31],[22,29],[22,28],[20,27],[20,27],[18,27],[16,27],[14,27],[14,27],[13,27],[13,27],[12,27],[12,27],[10,27],[9,27],[9,16],[9,16],[8,16],[8,16],[8,16],[8,16],[7,16],[6,16],[5,16],[5,16],[4,16],[4,14],[4,13],[4,13],[3,12],[3,13],[1,13],[2,13],[1,13],[1,13]];
export const cityPoints: Record<string, readonly [x: number, y: number]> = {
  "Casablanca": [341.3, 101.1], "Mohammedia": [348.6, 96.6], "El Jadida": [309.1, 113.8], "Settat": [340.4, 124.0], "Berrechid": [341.4, 113.4],
  "Nouaceur": [341.9, 109.3], "Bouskoura": [339.3, 106.0], "Benslimane": [357.8, 99.2], "Bouznika": [356.4, 92.4], "Médiouna": [343.9, 105.8],
  "Dar Bouazza": [333.4, 103.2], "Had Soualem": [332.0, 107.0], "Aïn Harrouda": [346.3, 98.5], "Tit Mellil": [345.0, 101.9], "Azemmour": [314.9, 112.5],
  "Sidi Bennour": [311.9, 138.0], "Rabat": [367.6, 83.2], "Salé": [369.1, 81.9], "Kénitra": [376.8, 73.6], "Témara": [365.3, 86.9], "Skhirat": [360.9, 89.9],
  "Bouknadel": [370.9, 79.0], "Khémisset": [394.9, 91.0], "Tiflet": [386.4, 88.2], "Sidi Kacem": [407.5, 75.0], "Sidi Slimane": [399.8, 73.4],
  "Souk El Arbaa": [397.5, 56.6], "Tanger": [403.1, 13.6], "Tétouan": [419.4, 20.9], "Al Hoceïma": [469.9, 34.1], "Larache": [391.7, 36.3], "Asilah": [396.0, 25.4],
  "Ksar El Kébir": [400.6, 44.0], "Chefchaouen": [423.1, 37.2], "Martil": [422.7, 19.3], "M'diq": [421.0, 16.6], "Fnideq": [419.8, 10.0], "Ouezzane": [412.1, 52.2],
  "Marrakech": [327.6, 178.8], "Ben Guerir": [328.5, 154.6], "Safi": [283.4, 152.0], "Essaouira": [264.7, 183.5], "El Kelâa des Sraghna": [347.7, 162.0],
  "Youssoufia": [308.3, 154.2], "Chichaoua": [300.1, 182.2], "Tahannaout": [328.6, 189.9], "Khouribga": [365.4, 128.8], "Béni Mellal": [384.9, 150.5],
  "Khénifra": [409.1, 126.6], "Oued Zem": [377.0, 129.5], "Fquih Ben Salah": [372.9, 143.9], "Kasba Tadla": [387.8, 140.1], "Bejaâd": [383.5, 133.2],
  "Azilal": [377.1, 165.6], "Fès": [432.4, 82.7], "Meknès": [413.1, 88.2], "Taza": [467.2, 75.6], "Sefrou": [438.4, 90.8], "Ifrane": [428.5, 102.7],
  "Azrou": [424.6, 106.6], "El Hajeb": [419.3, 96.5], "Taounate": [445.0, 62.6], "Missour": [467.8, 122.0], "Agadir": [270.7, 226.9], "Inezgane": [272.9, 229.8],
  "Aït Melloul": [274.3, 230.6], "Taroudant": [296.1, 225.2], "Tiznit": [266.0, 256.1], "Ouled Teïma": [284.4, 228.2], "Biougra": [278.7, 235.4], "Tata": [327.9, 254.3],
  "Oujda": [541.1, 56.8], "Nador": [505.0, 37.3], "Berkane": [526.6, 47.2], "Taourirt": [506.3, 67.7], "Guercif": [490.3, 75.0], "Jerada": [532.1, 71.5],
  "Saïdia": [529.4, 40.6], "Driouch": [489.0, 44.9], "Bouarfa": [539.1, 142.7], "Figuig": [564.9, 159.6], "Errachidia": [452.6, 166.7], "Ouarzazate": [365.8, 207.2],
  "Midelt": [441.3, 136.6], "Tinghir": [413.6, 183.4], "Zagora": [402.9, 230.7], "Erfoud": [459.3, 186.8], "Rissani": [458.2, 192.8], "Guelmim": [254.6, 284.5],
  "Tan-Tan": [217.8, 306.5], "Sidi Ifni": [250.5, 268.8], "Assa": [276.8, 299.6], "Laâyoune": [145.4, 359.0], "Boujdour": [99.0, 399.0], "Tarfaya": [153.8, 326.4],
  "Es-Semara": [197.8, 374.5], "Dakhla": [47.2, 496.6], "Aousserd": [104.5, 541.9],
};
const round = (n: number) => Math.round(n * 10) / 10;
const has = (row: number, i: number) => { const runs = rows[row] ?? []; for (let r = 0; r < runs.length; r += 2) if (i >= runs[r] && i <= runs[r + 1]) return true; return false; };
const at = (row: number, i: number) => [round(i * MAP.step + (row % 2) * MAP.step / 2), round(row * MAP.rowHeight)] as const;
/** The threads and the knots of the net, each as one path. A straight thread is one line, however many knots it crosses. */
export function net(): { threads: string; knots: string } {
  let threads = "", knots = "";
  const next = [(row: number, i: number) => [row, i + 1], (row: number, i: number) => [row + 1, i + (row % 2)], (row: number, i: number) => [row + 1, i - 1 + (row % 2)]] as const;
  const back = [(row: number, i: number) => [row, i - 1], (row: number, i: number) => [row - 1, i - 1 + (row % 2)], (row: number, i: number) => [row - 1, i + (row % 2)]] as const;
  rows.forEach((runs, row) => { for (let r = 0; r < runs.length; r += 2) for (let i = runs[r]; i <= runs[r + 1]; i++) {
    knots += `M${at(row, i).join(" ")}h0`;
    next.forEach((go, d) => {
      const [pr, pi] = back[d](row, i);
      if (has(pr, pi)) return; // the thread started earlier
      let [er, ei]: readonly number[] = [row, i];
      for (let [nr, ni] = go(er, ei); has(nr, ni); [nr, ni] = go(er, ei)) [er, ei] = [nr, ni];
      if (er !== row || ei !== i) threads += `M${at(row, i).join(" ")}L${at(er, ei).join(" ")}`;
    });
  } });
  return { threads, knots };
}
