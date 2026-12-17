(async function () {
  const main = document.getElementById("main");
  const slug = new URLSearchParams(location.search).get("sp");
  const data = await loadSpecies();
  const taken = await loadTaken();
  const s = data.species.find(x => x.slug === slug);

  document.getElementById("foot").innerHTML =
    `Sequence counts from NCBI GenBank and occurrence counts from GBIF, checked ${esc(data.checked)}. ` +
    `Map tiles from GBIF, OpenMapTiles and OpenStreetMap.`;

  if (!s) {
    main.innerHTML = `<p>Species not found. <a href="index.html">Back to all species</a>.</p>`;
    return;
  }
  document.title = `${s.common} · Invasive Species Project Browser`;

  const markerRows = s.markers.map(m => `
    <tr class="${m.marker === s.marker ? "suggested" : ""}">
      <td>${esc(m.marker)}${m.marker === s.marker ? " (suggested)" : ""}</td>
      <td class="num">${fmt(m.records)}</td>
      <td class="num">${fmt(m.na)}${m.checked < m.records ? "*" : ""}</td>
      <td class="num">${fmt(m.native)}${m.checked < m.records ? "*" : ""}</td>
      <td>${esc(m.top)}</td>
      <td><a href="${esc(m.url)}" target="_blank" rel="noopener">Search GenBank</a></td>
    </tr>`).join("");

  main.innerHTML = `
    <div class="species-head">
      <div>
        <h1>${esc(s.common)}</h1>
        <div class="sci">${esc(s.species)}</div>
        <div class="chips" style="margin-top:.5rem">
          <span class="chip">${esc(s.group)}</span>
          <span class="chip ${s.tier === "Recommended" ? "tier-rec" : "tier-ok"}">${esc(s.tier)}</span>
          ${s.se_yes ? '<span class="chip se">Southeast US</span>' : ""}
          ${taken.includes(s.slug) ? '<span class="chip taken">Taken</span>' : ""}
        </div>
        <table class="facts">
          <tr><th>Native range</th><td>${esc(s.native_range)}</td></tr>
          <tr><th>In southeastern US</th><td>${esc(s.se)}</td></tr>
          <tr><th>Suggested gene region</th><td>${esc(s.marker)}</td></tr>
          <tr><th>GBIF occurrences</th><td>${fmt(s.gbif.na)} in North America · ${fmt(s.gbif.native)} in the native range · ${fmt(s.gbif.total)} worldwide</td></tr>
          <tr><th>Notes</th><td>${esc(s.notes)}</td></tr>
        </table>
      </div>
      <figure class="photo" id="photo"></figure>
    </div>

    <section class="block">
      <h2>Where it occurs</h2>
      <div id="map"></div>
      <p class="legend">Hexagons show GBIF occurrence records (darker = more records). The map includes every record GBIF holds, so check for misplaced or captive records before modeling.
        <span id="gbiflinks"></span></p>
    </section>

    <section class="block">
      <h2>Sequence data in GenBank</h2>
      <p class="note">Counts are GenBank records (100–20,000 bp) whose country of origin is in North America or in the native range.
        Many records give no country, so the true numbers can be higher.
        ${s.markers.some(m => m.checked < m.records) ? "* Counted from the 600 newest records only, because this gene region has more than that." : ""}</p>
      <div style="overflow-x:auto">
      <table class="data">
        <thead><tr>
          <th>Gene region</th><th class="num">Records</th>
          <th class="num">North America</th><th class="num">Native range</th><th>Top countries in sample</th><th></th>
        </tr></thead>
        <tbody>${markerRows}</tbody>
      </table>
      </div>
    </section>

    <section class="block">
      <h2>Student results</h2>
      <div class="results" id="results"><p class="empty">Loading…</p></div>
    </section>`;

  // Photo
  inatPhoto(s.species).then(p => {
    const fig = document.getElementById("photo");
    if (!p) { fig.remove(); return; }
    fig.innerHTML = `<img src="${esc(p.large || p.thumb)}" alt="${esc(s.common)}">
      <figcaption>${esc(p.attribution)} · <a href="${esc(p.taxonUrl)}" target="_blank" rel="noopener">iNaturalist</a></figcaption>`;
  });

  // Map
  const map = L.map("map", { worldCopyJump: true }).setView([25, 10], 2);
  // Background map: GBIF's own basemap (no key needed); fall back to OpenStreetMap if it fails.
  const osmAttr = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
  const base = L.tileLayer("https://tile.gbif.org/3857/omt/{z}/{x}/{y}@1x.png?style=gbif-light", {
    maxZoom: 12,
    attribution: '&copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> ' + osmAttr
  }).addTo(map);
  let swapped = false;
  base.on("tileerror", () => {
    if (swapped) return;
    swapped = true;
    map.removeLayer(base);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 12, attribution: osmAttr })
      .addTo(map).bringToBack();
  });

  const key = await gbifKey(s.species);
  const links = document.getElementById("gbiflinks");
  if (key) {
    L.tileLayer(
      "https://api.gbif.org/v2/map/occurrence/density/{z}/{x}/{y}@1x.png?srs=EPSG:3857&taxonKey=" + key +
      "&bin=hex&hexPerTile=40&style=classic.poly",
      { maxZoom: 12, opacity: 0.85, attribution: 'Occurrences &copy; <a href="https://www.gbif.org">GBIF</a>' }
    ).addTo(map);
    links.innerHTML = ` <a href="https://www.gbif.org/species/${key}" target="_blank" rel="noopener">GBIF species page</a> ·
      <a href="https://www.gbif.org/occurrence/search?taxon_key=${key}&has_coordinate=true&has_geospatial_issue=false" target="_blank" rel="noopener">Browse and download occurrences</a>`;
  } else {
    links.textContent = " (GBIF could not be reached, so the occurrence layer is missing.)";
  }

  // Student results: results/<slug>/index.md, written in Markdown.
  const box = document.getElementById("results");
  try {
    const res = await fetch(`results/${s.slug}/index.md`, { cache: "no-cache" });
    if (!res.ok) throw new Error("none");
    const md = await res.text();
    const html = DOMPurify.sanitize(marked.parse(md));
    box.innerHTML = html;
    // Make relative image and link paths point inside this species' results folder.
    box.querySelectorAll("img[src], a[href]").forEach(el => {
      const attr = el.tagName === "IMG" ? "src" : "href";
      const v = el.getAttribute(attr);
      if (v && !/^([a-z]+:|\/|#)/i.test(v)) el.setAttribute(attr, `results/${s.slug}/${v}`);
    });
  } catch (e) {
    box.innerHTML = `<p class="empty">No results posted yet.</p>`;
  }
})();
