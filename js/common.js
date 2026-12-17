// Shared helpers for the species browser.

async function loadSpecies() {
  const res = await fetch("data/species.json");
  if (!res.ok) throw new Error("Could not load data/species.json");
  return res.json();
}

async function loadTaken() {
  try {
    const res = await fetch("data/taken.json");
    if (!res.ok) return [];
    const j = await res.json();
    return Array.isArray(j.taken) ? j.taken : [];
  } catch (e) {
    return [];
  }
}

function fmt(n) {
  return Number(n).toLocaleString("en-US");
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Representative photo from iNaturalist, shown only when it carries an open license.
async function inatPhoto(name) {
  const cacheKey = "inat:" + name;
  try {
    const hit = sessionStorage.getItem(cacheKey);
    if (hit) return JSON.parse(hit);
  } catch (e) { /* storage unavailable */ }
  try {
    const url = "https://api.inaturalist.org/v1/taxa?rank=species&per_page=5&q=" + encodeURIComponent(name);
    const j = await fetch(url).then(r => r.json());
    const t = (j.results || []).find(x => x.name === name) || (j.results || [])[0];
    const p = t && t.default_photo;
    if (!p || !p.license_code) return null;
    const out = {
      thumb: p.medium_url || p.square_url,
      large: (p.medium_url || "").replace("medium", "large"),
      attribution: p.attribution,
      taxonUrl: "https://www.inaturalist.org/taxa/" + t.id
    };
    try { sessionStorage.setItem(cacheKey, JSON.stringify(out)); } catch (e) { /* ignore */ }
    return out;
  } catch (e) {
    return null;
  }
}

// GBIF backbone key for a scientific name (used for map tiles and links).
async function gbifKey(name) {
  try {
    const j = await fetch("https://api.gbif.org/v1/species/match?strict=true&name=" + encodeURIComponent(name)).then(r => r.json());
    if (j && j.usageKey) return j.acceptedUsageKey || j.usageKey;
  } catch (e) { /* fall through */ }
  try {
    const j = await fetch("https://api.gbif.org/v2/species/match?scientificName=" + encodeURIComponent(name)).then(r => r.json());
    if (j && j.usage && j.usage.key) return j.acceptedUsage ? j.acceptedUsage.key : j.usage.key;
  } catch (e) { /* ignore */ }
  return null;
}
