// Run with `npm test`. Both TV boards follow the design mock and are read from 2–4 m, so every text colour token in
// dashboard.css must reach WCAG AA (4.5:1) on the white cards (raised) and on the page (surface); white and the muted
// tones must reach it on the navy band and the UFE-blue panel, and the neon accent only ever sits on navy, brand or
// ink. Home/TV components must not paint text in the old dark-theme way (`text-surface` on a filled chip), and the
// navy band bleeds to the screen edge with a slanted bottom edge.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("src/app/dashboard.css");

/** A colour token's hex from dashboard.css, or null when missing. */
function token(source, name) {
  const m = source.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\b`));
  return m ? m[1] : null;
}

/** WCAG 2 relative luminance of #RRGGBB. */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Pairs below WCAG AA for normal text, as "fg on bg (ratio)". */
function belowAA(pairs) {
  return pairs.filter(([fg, bg]) => contrast(fg, bg) < 4.5).map(([fg, bg]) => `${fg} on ${bg} (${contrast(fg, bg).toFixed(2)})`);
}

const TEXT_TOKENS = ["ink", "ink-muted", "brand", "open", "done", "late", "amber"];

test("every text token is ≥4.5:1 on #FFFFFF and on surface", () => {
  const raised = token(css, "raised");
  const surface = token(css, "surface");
  assert.equal(raised?.toLowerCase(), "#ffffff");
  assert.ok(surface, "--color-surface");
  const pairs = TEXT_TOKENS.flatMap((name) => {
    const hex = token(css, name);
    assert.ok(hex, `--color-${name}`);
    return [[hex, raised], [hex, surface]];
  });
  assert.deepEqual(belowAA(pairs), []);
});

test("white, the muted tones and neon are ≥4.5:1 on the navy band, the UFE-blue panel and the ink tag", () => {
  const [navy, brand, ink] = ["navy", "brand", "ink"].map((n) => token(css, n));
  const neon = token(css, "neon");
  assert.ok(neon, "--color-neon");
  assert.deepEqual(
    belowAA([
      ["#ffffff", navy],
      ["#ffffff", brand],
      [token(css, "on-navy-muted"), navy],
      [token(css, "on-brand-muted"), brand],
      [neon, navy],
      [neon, brand],
      [neon, ink],
      [token(css, "late"), token(css, "late-soft")],
      [token(css, "ink"), token(css, "selected")],
      [token(css, "ink"), token(css, "subtle")],
    ]),
    [],
  );
});

test("rejects neon text on white: the accent is for dark backgrounds only", () => {
  assert.equal(belowAA([[token(css, "neon"), token(css, "raised")]]).length, 1);
});

test("rejects a text token below 4.5:1", () => {
  assert.equal(belowAA([["#a9b6d8", "#ffffff"]]).length, 1); // the old dark-theme label colour on white
  assert.equal(belowAA([["#777777", "#ffffff"]]).length, 1); // 4.48:1, just below
  assert.equal(belowAA([["#767676", "#ffffff"]]).length, 0); // 4.54:1, just above
  assert.equal(token(":root { --color-ink: red; }", "ink"), null);
});

const TV_FILES = [
  "src/app/page.tsx",
  ...["HomeTopBar", "HomeHero", "OpenRequests", "DecidedBy", "Breakdown", "FlowChart", "RefreshButton", "LiveStatus", "UfeBand", "Segmented", "Card"].map(
    (n) => `src/components/${n}.tsx`,
  ),
  ...["Avatar", "PersonMenu", "Rotator", "StackBar", "TvFilterBar", "TvHero", "TvLanes", "TvLate", "TvPeople", "TvPersonTasks", "TvShell", "TvTopBar", "TvSystems"].map(
    (n) => `src/components/tv/${n}.tsx`,
  ),
  "src/components/TaskRow.tsx",
  "src/components/BoardBackground.tsx",
  "src/app/error.tsx",
  "src/app/tasks/error.tsx",
];

/** The dark theme's «text in the page colour on a filled chip»; on the white theme that text would vanish. */
const usesSurfaceText = (source) => /\btext-surface\b/.test(source);

test("home and TV components never paint text in the surface colour", () => {
  for (const file of TV_FILES) assert.equal(usesSurfaceText(read(file)), false, file);
});

test("rejects text-surface on a filled chip", () => {
  assert.equal(usesSurfaceText('className="bg-open font-bold text-surface"'), true);
  assert.equal(usesSurfaceText('className="bg-brand text-white bg-surface"'), false);
});

/** The old navy band: a dark strip behind the board head (bg-navy / a slanted clip-path). */
const hasNavyBand = (source) => /\bbg-navy\b/.test(source) || /clip-path:polygon/.test(source);

// Both boards went back to thugga's original look (d9ba140): the head sits straight on the blue gradient, one slim row
// (tests/home-style.test.mjs checks the gradient itself).
test("both boards: the head is one slim row on the gradient, no navy band", () => {
  const head = read("src/components/UfeBand.tsx");
  assert.equal(hasNavyBand(head), false);
  assert.match(head, /<header className="flex h-\[2\.7em\] /); // was 4.18em plus a 2.8em gap under it
  for (const file of ["src/components/tv/TvTopBar.tsx", "src/components/HomeTopBar.tsx"]) assert.match(read(file), /<UfeBand\b/, file);
  for (const file of ["src/app/page.tsx", "src/components/tv/TvShell.tsx"]) assert.match(read(file), /\bisolate\b/, file); // background under the content
});

test("rejects the old navy band coming back", () => {
  assert.equal(hasNavyBand('<div className="absolute inset-x-0 top-0 -z-10 bg-navy [clip-path:polygon(0_0,100%_0,100%_80%,0_100%)]" />'), true);
  assert.equal(hasNavyBand('<header className="flex h-[2.7em] text-white">'), false);
  assert.equal(hasNavyBand(read("src/components/TasksHeader.tsx")), false); // the list view's head too
});

test("the layout loads the theme from dashboard.css (white page, Montserrat)", () => {
  assert.match(read("src/app/layout.tsx"), /import "\.\/dashboard\.css"/);
  assert.match(read("src/app/dashboard.css"), /--color-surface:\s*#f4f5f8/);
});

test("rejects loading a globals.css again (a stale one on the server kept the old dark theme)", () => {
  assert.doesNotMatch(read("src/app/layout.tsx"), /import "\.\/globals\.css"/);
});
