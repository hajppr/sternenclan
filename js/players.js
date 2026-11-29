// Mitspielende Kinder: werden in der Spielleitung (#/gm) eingetragen, es gibt keine Standardnamen.
// Gespeichert getrennt vom Spielstand, damit „Spielstand zurücksetzen“ den Clan nicht löscht.
import { GAME } from './config.js';

const KEY = `${GAME.storageKey}-players`;

export function getPlayers() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) return saved;
  } catch { /* nichts gespeichert */ }
  return [];
}

export function clearPlayers() {
  try { localStorage.removeItem(KEY); } catch { /* egal */ }
}

export function savePlayers(players) {
  try { localStorage.setItem(KEY, JSON.stringify(players)); } catch { /* privater Modus */ }
}

// Für den Einrichtungs-Link (#/setup/…). Möglichst kurz, damit der QR-Code grob bleibt
// und sich gut scannen lässt – deshalb schlichter Text statt JSON/base64:
//   Kinder durch „!“ getrennt, Felder durch „~“: Vorname~Schulname~Kriegername~Rolle~m
//   dann „*“, dann GPS-Punkte durch „!“ getrennt: Station~lat·10⁵~lon·10⁵~acc
// Rolle und Station als Nummer, Zahlen in Basis 36. 5 Nachkommastellen ≈ 1 m.
const E5 = 1e5;
const ROLE_KEYS = Object.keys(GAME.roles);
const STATION_IDS = GAME.stations.map(s => s.id);
const b36 = n => n.toString(36);
const n36 = t => parseInt(t, 36);
// encodeURIComponent lässt ! * ~ ' ( ) stehen – die brauchen wir als Trenner, also mit kodieren
const field = v => encodeURIComponent(v ?? '').replace(/[!*~'()]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

export function encodeSetup({ players = [], geo = {} }) {
  const kids = players.map(p =>
    [field(p.name), field(p.apprentice), field(p.warrior), b36(ROLE_KEYS.indexOf(p.role)), p.gender === 'm' ? 'm' : ''].join('~'));
  const points = Object.entries(geo).filter(([id]) => STATION_IDS.includes(id)).map(([id, g]) =>
    [b36(STATION_IDS.indexOf(id)), b36(Math.round(g.lat * E5)), b36(Math.round(g.lon * E5)), g.acc != null ? b36(g.acc) : ''].join('~'));
  return `${kids.join('!')}*${points.join('!')}`;
}

function decodeText(text) {
  const [kids, points] = text.split('*');
  const list = t => (t ? t.split('!').map(x => x.split('~')) : []);
  return {
    players: list(kids).map(([name, apprentice, warrior, role, m]) => ({
      name: decodeURIComponent(name), apprentice: decodeURIComponent(apprentice), warrior: decodeURIComponent(warrior),
      role: ROLE_KEYS[n36(role)], gender: m ? 'm' : 'w',
    })),
    geo: Object.fromEntries(list(points).map(([st, lat, lon, acc]) =>
      [STATION_IDS[n36(st)], { lat: n36(lat) / E5, lon: n36(lon) / E5, ...(acc && { acc: n36(acc) }) }])),
  };
}

// Ältere Links: { players, geo } bzw. nur die Spielerinnen-Liste als JSON → base64url
function decodeBase64(text) {
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
  return Array.isArray(data) ? { players: data } : data;
}

export function decodeSetup(text) {
  try {
    // Neues Format enthält immer „*“ (Trenner Kinder/GPS), base64 nie
    const { players = [], geo = {} } = text.includes('*') ? decodeText(text) : decodeBase64(text);
    // players darf leer sein (Link nur mit GPS-Punkten) – dann bleibt der Clan auf dem Gerät unverändert.
    const validPlayers = Array.isArray(players) && players.every(p => p.apprentice && p.warrior && GAME.roles[p.role]);
    const validGeo = Object.keys(geo).every(id => id !== 'undefined') && Object.values(geo).every(g => Number.isFinite(g.lat) && Number.isFinite(g.lon));
    const hasContent = players.length || Object.keys(geo).length;
    return validPlayers && validGeo && hasContent ? { players, geo } : null;
  } catch {
    return null;
  }
}

// Rollen-Rätsel: jede vergebene Rolle steuert ihre Zahl bei (doppelte Rollen nur einmal).
export function roleOrder(order) {
  const assigned = [...new Set(getPlayers().map(p => p.role))];
  if (!assigned.length) return order.slice(0, 4); // noch kein Clan (z. B. Testmodus)
  const result = order.filter(r => assigned.includes(r));
  for (const r of assigned) if (!result.includes(r)) result.push(r);
  return result;
}

// Geschlecht: p.gender = 'w' | 'm' (fehlt = 'w', alte Einträge)
export const isMale = p => p?.gender === 'm';
export const gw = (p, w, m) => (isMale(p) ? m : w);

// Rollentitel für eine Person (Heilerin / Heiler)
export const roleTitle = p => {
  const r = GAME.roles[p.role];
  return r ? (isMale(p) ? r.m || r.title : r.title) : '';
};

// Rollentitel fürs Rollen-Rätsel: nach denen, die die Rolle haben (gemischt: „Jägerin/Jäger“)
export function roleLabel(key) {
  const r = GAME.roles[key];
  const holders = getPlayers().filter(p => p.role === key);
  const hasM = holders.some(isMale), hasW = holders.some(p => !isMale(p));
  if (hasM && hasW) return `${r.title}/${r.m}`;
  return hasM ? r.m : r.title;
}

// Sammelbegriff für die ganze Gruppe: nur Mädchen → w, nur Jungen → m, gemischt → beides
export function groupWord(w, m) {
  const ps = getPlayers();
  const hasM = ps.some(isMale), hasW = ps.some(p => !isMale(p));
  if (hasM && hasW) return `${w} und ${m}`;
  return hasM ? m : w;
}

// Namensvorschläge im Warrior-Cats-Stil: Schulname = Präfix + „pfote“, Kriegername = Präfix + Suffix.
const PREFIXES = {
  both: ['Funken', 'Blatt', 'Nebel', 'Stern', 'Mond', 'Sturm', 'Regen', 'Wolken', 'Schnee', 'Bernstein',
    'Distel', 'Farn', 'Eis', 'Licht', 'Kiesel', 'Glut', 'Silber', 'Moos'],
  w: ['Rosen', 'Feder', 'Tau', 'Efeu', 'Honig', 'Beeren', 'Blüten', 'Lilien'],
  m: ['Fels', 'Eichen', 'Dornen', 'Aschen', 'Falken', 'Donner', 'Flammen', 'Bären'],
};
const SUFFIXES = {
  both: ['herz', 'sturm', 'flug', 'kralle', 'fell', 'pelz', 'schweif', 'blick', 'tatze', 'wind', 'licht'],
  w: ['glanz', 'blüte', 'feder'],
  m: ['zahn', 'pranke', 'kralle'],
};

const pick = list => list[Math.floor(Math.random() * list.length)];

export function suggestNames(prefix, gender = 'w') {
  const g = gender === 'm' ? 'm' : 'w';
  const p = prefix || pick([...PREFIXES.both, ...PREFIXES[g]]);
  return { apprentice: `${p}pfote`, warrior: `${p}${pick([...SUFFIXES.both, ...SUFFIXES[g]])}` };
}
