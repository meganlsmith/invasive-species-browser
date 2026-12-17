(async function () {
  const data = await loadSpecies();
  const taken = await loadTaken();
  const species = data.species;

  const groupSel = document.getElementById("group");
  [...new Set(species.map(s => s.group))].sort().forEach(g => {
    const o = document.createElement("option");
    o.textContent = g;
    groupSel.appendChild(o);
  });

  document.getElementById("foot").innerHTML =
    `Sequence counts from NCBI GenBank and occurrence counts from GBIF, checked ${esc(data.checked)}. ` +
    `Photos from iNaturalist, credited on each image. Maps load live from GBIF.`;

  const grid = document.getElementById("grid");
  const cards = species.map(s => {
    const best = s.markers.find(m => m.marker === s.marker) || s.markers[0];
    const a = document.createElement("a");
    a.className = "card";
    a.href = "species.html?sp=" + encodeURIComponent(s.slug);
    a.innerHTML = `
      <div class="photo" aria-hidden="true"></div>
      <div class="body">
        <h2>${esc(s.common)}</h2>
        <div class="sci">${esc(s.species)}</div>
        <div class="chips">
          <span class="chip">${esc(s.group)}</span>
          <span class="chip ${s.tier === "Recommended" ? "tier-rec" : "tier-ok"}">${esc(s.tier)}</span>
          ${s.se_yes ? '<span class="chip se">Southeast US</span>' : ""}
          ${taken.includes(s.slug) ? '<span class="chip taken">Taken</span>' : ""}
        </div>
        <div class="stat">${esc(best.marker)}: ${fmt(best.na)} North American · ${fmt(best.native)} native sequences</div>
        <div class="stat">Native to ${esc(s.native_range)}</div>
      </div>`;
    inatPhoto(s.species).then(p => {
      if (p) a.querySelector(".photo").style.backgroundImage = `url("${p.thumb}")`;
    });
    grid.appendChild(a);
    return { s, el: a };
  });

  const q = document.getElementById("q");
  const tier = document.getElementById("tier");
  const se = document.getElementById("se");
  const avail = document.getElementById("avail");
  const count = document.getElementById("count");

  function apply() {
    const text = q.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach(({ s, el }) => {
      const ok =
        (!text || (s.common + " " + s.species).toLowerCase().includes(text)) &&
        (!groupSel.value || s.group === groupSel.value) &&
        (!tier.value || s.tier === tier.value) &&
        (!se.checked || s.se_yes) &&
        (!avail.checked || !taken.includes(s.slug));
      el.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    count.textContent = `${shown} of ${cards.length} species`;
  }
  [q, groupSel, tier, se, avail].forEach(el => el.addEventListener("input", apply));
  apply();
})();
