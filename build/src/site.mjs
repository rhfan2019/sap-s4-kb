import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './load.mjs';
import { renderBody } from './markup.mjs';
import { checkReviewed } from './reviewed.mjs';
import { renderDiagrams, checkDiagramLinks, DEFAULT_CACHE_DIR } from './diagrams.mjs';
import {
  esc, chip, header, footer, badges, pageSections, indexGroups, fillTemplate, TYPE_LABELS,
  fieldsSection, allFieldsSection, borLabel, placeDiagram, dropEmptyCards,
} from './html.mjs';

const buildRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Load, render and validate everything without writing.
 * Returns { pages, rendered: Map<id, {html, links}>, errors, warnings }.
 */
export function checkSite({ contentDir }) {
  const { pages, glossary, errors } = loadContent(contentDir);
  const rendered = new Map();
  if (errors.length) return { pages, rendered, errors, warnings: [] };
  const pagesById = new Map(pages.map(p => [p.id, p]));
  for (const page of pages) {
    const r = renderBody(page, { pagesById, glossary });
    errors.push(...r.errors);
    rendered.set(page.id, r);
  }
  errors.push(...checkReviewed(pages, path.join(contentDir, 'reviewed.json')));
  errors.push(...checkDiagramLinks(pages, { contentDir }));
  return { pages, rendered, errors, warnings: [] };
}

/** Map<id, Page[]> of pages that reference each id (body links, related, prereqs). */
function computeBacklinks(pages, rendered) {
  const back = new Map(pages.map(p => [p.id, []]));
  for (const p of pages) {
    const targets = new Set([...rendered.get(p.id).links, ...p.related, ...p.prereqs]);
    for (const t of targets) if (t !== p.id && back.has(t)) back.get(t).push(p);
  }
  return back;
}

function writeSite(dir, { pages, rendered, embeds }) {
  const pagesById = new Map(pages.map(p => [p.id, p]));
  const backlinks = computeBacklinks(pages, rendered);
  const shared = { header: header(), footer: footer() };

  for (const page of pages) {
    const s = pageSections(page, {
      pagesById, backlinks: backlinks.get(page.id), diagramHtml: page.diagram && embeds.get(page.diagram),
    });
    const r = rendered.get(page.id);
    const { body, diagram } = placeDiagram(r.html, s.diagram, r.diagramSlot);
    const html = dropEmptyCards(fillTemplate('page.html', {
      ...shared, ...s, diagram,
      title: esc(page.title), summary: esc(page.summary), chip: chip(page.type), bor: borLabel(page), badges: badges(page),
      fields: fieldsSection(page, pagesById),
      allFields: allFieldsSection(page, pagesById),
      body,
    }));
    fs.writeFileSync(path.join(dir, `${page.id}.html`), html);
  }

  fs.writeFileSync(path.join(dir, 'index.html'),
    fillTemplate('index.html', { ...shared, count: String(pages.length), groups: indexGroups(pages) }));

  const index = pages.map(p => ({
    id: p.id, title: p.title, aliases: p.aliases, summary: p.summary, type: p.type, label: TYPE_LABELS[p.type],
  }));
  fs.writeFileSync(path.join(dir, 'search-index.js'), `window.SEARCH_INDEX = ${JSON.stringify(index)};\n`);

  fs.mkdirSync(path.join(dir, 'assets'));
  for (const f of ['site.css', 'site.js'])
    fs.copyFileSync(path.join(buildRoot, 'assets', f), path.join(dir, 'assets', f));
}

/** Replace outDir with tmpDir as atomically as the filesystem allows. */
function swapDir(tmpDir, outDir) {
  const old = `${tmpDir}.old`;
  const had = fs.existsSync(outDir);
  if (had) fs.renameSync(outDir, old);
  try { fs.renameSync(tmpDir, outDir); }
  catch (e) { if (had) fs.renameSync(old, outDir); throw e; }
  if (had) fs.rmSync(old, { recursive: true, force: true });
}

/** diagrams: false (CLI --no-diagrams) = use cached diagrams only, never run archify. */
export function buildSite({ contentDir, outDir, diagrams = true, cacheDir = DEFAULT_CACHE_DIR, runner }) {
  const { pages, rendered, errors, warnings } = checkSite({ contentDir });
  if (errors.length) return { pages: pages.length, errors, warnings };

  outDir = path.resolve(outDir);
  fs.mkdirSync(path.dirname(outDir), { recursive: true });
  const tmpDir = path.join(path.dirname(outDir), `.${path.basename(outDir)}.tmp-${process.pid}-${Date.now()}`);
  fs.mkdirSync(tmpDir);
  try {
    const d = renderDiagrams(pages, { contentDir, outDir: tmpDir, cacheDir, runner, cacheOnly: !diagrams });
    if (d.errors.length) { // normally caught by checkSite already; kept so renderDiagrams errors can never be ignored
      fs.rmSync(tmpDir, { recursive: true, force: true });
      return { pages: pages.length, errors: d.errors, warnings };
    }
    const embeds = d.embeds;
    warnings.push(...d.warnings);
    writeSite(tmpDir, { pages, rendered, embeds });
    swapDir(tmpDir, outDir);
  } catch (e) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    throw e;
  }
  return { pages: pages.length, errors: [], warnings };
}
