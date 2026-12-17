# Invasive Species Project Browser

A static website for BIO 4990/6990 (The Biology of Invasive Species, Spring 2027). Students browse 34 candidate species, see live GBIF occurrence maps and GenBank sequence counts by range, and later post their own results.

It is plain HTML, CSS and JavaScript. There is no build step.

## Put it on GitHub Pages

1. Create a new GitHub repository (e.g. `invasive-species-browser`) and upload the contents of this folder to it, keeping the folder structure.
2. In the repository, go to **Settings → Pages**, set **Source** to *Deploy from a branch*, pick `main` and `/ (root)`, and save.
3. After a minute the site is live at `https://meganlsmith.github.io/invasive-species-browser/`.

To preview locally, run `python3 -m http.server` in this folder and open http://localhost:8000. Opening `index.html` directly from disk will not load the data.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `js/index.js` | Browse page with search and filters |
| `species.html`, `js/species.js` | One page per species (`species.html?sp=<slug>`) |
| `data/species.json` | Species list, notes, and GenBank/GBIF counts (checked 2026-12-16) |
| `data/taken.json` | Species students have claimed; shown as "Taken" |
| `results/<slug>/index.md` | A student's results for that species (Markdown) |
| `results/_template/index.md` | Starting template for results |

## Mark a species as taken

Add its slug to `data/taken.json`:

```json
{ "taken": ["aedes-albopictus", "pueraria-montana"] }
```

Slugs are the scientific name in lower case with a hyphen (e.g. `pterois-volitans`). Student names are not shown, which keeps the public site FERPA-friendly.

## Add student results

1. Copy `results/_template/` to `results/<slug>/` (e.g. `results/pterois-volitans/`).
2. Edit `index.md` in Markdown and put figures (`sdm_map.png`, `gene_tree.png`, a brochure PDF) in the same folder. Use plain file names in the Markdown; the page points them at the right folder.
3. Commit. The species page shows the results under **Student results**.

Students can submit through pull requests, or you can upload their files yourself.

## Data sources

- **Sequences:** NCBI GenBank (nuccore). For each species, records of 100–20,000 bp for common gene regions (COI, cytb, control region, 16S for animals; ITS, matK, rbcL, trnL-F, psbA-trnH for plants) were counted by country of origin. Where a region had over 600 records, only the 600 newest were checked. Records without a country are not counted.
- **Occurrences:** GBIF records with coordinates and no geospatial issues, by country. Maps load live from GBIF's map API.
- **Photos:** iNaturalist default photos, shown only when openly licensed, with the photographer's credit.
- See NCBI's [policies and disclaimer](https://www.ncbi.nlm.nih.gov/home/about/policies/) and GBIF's [data use terms](https://www.gbif.org/terms).

To update counts, rerun the NCBI/GBIF queries and replace `data/species.json`.
