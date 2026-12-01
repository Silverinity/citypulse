const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");

test("application JavaScript parses", () => {
  assert.doesNotThrow(() => new Function(app));
});

test("HTML IDs are unique", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual([...new Set(duplicates)], []);
});

test("all direct JavaScript DOM lookups resolve", () => {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  const references = [...app.matchAll(/\$\("([^"]+)"\)/g)].map((match) => match[1]);
  const missing = [...new Set(references.filter((id) => !ids.has(id)))];
  assert.deepEqual(missing, []);
});

test("navigation tabs point to existing views", () => {
  const tabs = [...html.matchAll(/data-view="([^"]+)"/g)].map((match) => match[1]);
  const missing = tabs.filter((view) => !html.includes('id="view-' + view + '"'));
  assert.deepEqual(missing, []);
});

test("map layer controls and shortcuts are valid", () => {
  const controls = new Set([...html.matchAll(/data-layer="([^"]+)"/g)].map((match) => match[1]));
  const shortcuts = [...html.matchAll(/data-layer-go="([^"]+)"/g)].map((match) => match[1]);
  const missing = shortcuts.filter((layer) => !controls.has(layer));
  assert.deepEqual(missing, []);
});

test("official traffic road layer is enabled and refreshable", () => {
  assert.match(html, /data-layer="roads" checked/);
  assert.match(app, /if\(state\.layers\.roads\)loadRoadLayer\(\)/);
  assert.match(app, /if\(state\.layers\.roads\)tasks\.push\(loadRoadLayer\(\)\)/);
});

test("new data-health and official-air panels have render targets", () => {
  assert.match(html, /id="source-health-list"/);
  assert.match(html, /id="official-air-list"/);
  assert.match(html, /id="rush-hour-chart"/);
  assert.match(app, /function renderSourceHealth/);
  assert.match(app, /function renderOfficialAirList/);
});

test("CSS braces are balanced", () => {
  const opens = (css.match(/{/g) || []).length;
  const closes = (css.match(/}/g) || []).length;
  assert.equal(opens, closes);
});
