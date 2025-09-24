// Name screening against a user supplied watchlist (fuzzy, alias and date-of-birth aware).
const TITLES = new Set(["mr", "mrs", "ms", "miss", "dr", "prof", "sir", "mx"]);

function tokens(name) {
  const text = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  return text.replace(/[^a-z0-9]+/g, " ").split(" ").filter((t) => t && !TITLES.has(t));
}

function jw(a, b) {
  if (a === b) return 1.0;
  const la = a.length;
  const lb = b.length;
  if (la === 0 || lb === 0) return 0.0;
  const dist = Math.max(Math.floor(Math.max(la, lb) / 2) - 1, 0);
  const am = new Array(la).fill(false);
  const bm = new Array(lb).fill(false);
  let matches = 0;
  for (let i = 0; i < la; i++) {
    for (let j = Math.max(0, i - dist); j < Math.min(lb, i + dist + 1); j++) {
      if (!bm[j] && a[i] === b[j]) {
        am[i] = bm[j] = true;
        matches++;
        break;
      }
    }
  }
  if (matches === 0) return 0.0;
  let k = 0;
  let trans = 0;
  for (let i = 0; i < la; i++) {
    if (am[i]) {
      while (!bm[k]) k++;
      if (a[i] !== b[k]) trans++;
      k++;
    }
  }
  const jaro = (matches / la + matches / lb + (matches - Math.floor(trans / 2)) / matches) / 3;
  if (jaro <= 0.7) return jaro;
  let p = 0;
  while (p < Math.min(4, la, lb) && a[p] === b[p]) p++;
  return jaro + p * 0.1 * (1 - jaro);
}

function nameScore(ta, tb) {
  if (!ta.length || !tb.length) return 0.0;
  const whole = jw([...ta].sort().join(" "), [...tb].sort().join(" "));
  const [short, long] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  const each = short.reduce((acc, t) => acc + Math.max(...long.map((u) => (t === u ? 1.0 : (t.length === 1 || u.length === 1) && t[0] === u[0] ? 0.9 : jw(t, u)))), 0) / short.length;
  return Math.max(whole, each - Math.min(0.1, 0.02 * (long.length - short.length)));
}

export function screenName(name, entries, threshold = 0.88, dob = null) {
  const query = tokens(name);
  const hits = [];
  for (const entry of entries) {
    let best = 0.0;
    let via = entry.name;
    for (const candidate of [entry.name, ...(entry.aliases || [])]) {
      const s = nameScore(query, tokens(candidate));
      if (s > best) {
        best = s;
        via = candidate;
      }
    }
    const reasons = [];
    if (dob && entry.dob) {
      if (dob === entry.dob) {
        best = Math.min(1.0, best + 0.05);
        reasons.push("date of birth matches");
      } else if (Math.abs(Number(dob.slice(0, 4)) - Number(entry.dob.slice(0, 4))) > 1) {
        best *= 0.9;
        reasons.push("birth year differs by more than one");
      }
    }
    if (best >= threshold) hits.push({ name: entry.name, matched_on: via, score: Math.round(best * 10000) / 10000, reasons, list: entry.list ?? null });
  }
  hits.sort((a, b) => b.score - a.score || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return { hits, count: hits.length, clear: hits.length === 0 };
}
