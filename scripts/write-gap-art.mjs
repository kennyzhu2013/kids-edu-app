import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  apple,
  bread,
  clock,
  clockFace,
  dry,
  host,
  icon,
  nose,
  numeral,
  place,
  plane,
  plate,
  sprites,
  stage,
  stop,
} from "./art-library.mjs";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "public/art");
const kit = sprites();

function cover(who, pose, props) {
  const bits = [];
  if (who) {
    const x = who === "mia" ? 72 : 62;
    const y = 86;
    const s = who === "mia" ? 0.86 : 0.78;
    bits.push(host(who, pose, x, y, s));
  }
  for (const [name, x, y, s] of props) bits.push(place(name, x, y, s, kit));
  return stage(bits.join(""));
}

function row(names, x0, y, gap, s) {
  return names.map((name, index) => [name, x0 + index * gap, y, s]);
}

const covers = {
  "cover-math-life-06": () =>
    cover("sprout", "idle", [
      ["plate", 168, 100, 0.7],
      ["apple", 160, 78, 0.28],
      ["apple", 180, 80, 0.28],
      ["plate", 230, 100, 0.7],
      ["apple", 222, 78, 0.28],
      ["apple", 242, 80, 0.28],
    ]),
  "cover-math-life-07": () => cover("sprout", "wave", [["ballR", 168, 80, 0.5], ["n2", 214, 78, 0.55], ["candy", 250, 100, 0.55]]),
  "cover-math-life-08": () => cover("sprout", "idle", row(["kidR", "kidB", "kidG"], 150, 90, 42, 0.7)),
  "cover-math-life-09": () => cover("sprout", "wave", [["book", 168, 86, 0.7], ["big", 214, 78, 0.4], ["small", 246, 96, 0.4]]),
  "cover-math-life-10": () => cover("sprout", "happy", [["plate", 160, 90, 0.5], ["n1", 206, 78, 0.45], ["toybox", 246, 96, 0.5]]),
};

function scallop() {
  const n = 18;
  const cx = 60;
  const cy = 58;
  const radius = 46;
  let d = "";
  for (let i = 0; i <= n; i += 1) {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    const bump = i % 2 === 0 ? 0 : 7;
    const x = cx + Math.cos(angle) * (radius - bump);
    const y = cy + Math.sin(angle) * (radius - bump);
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d}Z`;
}

function sticker(sprite, ring) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<path d="${scallop()}" fill="${ring}" stroke="#fff8ef" stroke-width="3"/>
<circle cx="60" cy="58" r="34" fill="#fff8ef" stroke="#5c4036" stroke-width="2.5"/>
<g transform="translate(60 60) scale(0.7)">${sprite}</g>
<path d="M88 16l2.4 6.4 6.6 1.6-6.6 2.2-2.4 6.6-2.2-6.6-6.6-2.2 6.6-1.6z" fill="#ffc44d" stroke="#5c4036" stroke-width="1.3" stroke-linejoin="round"/>
</svg>
`;
}

const themes = {
  "eng-starter-01": ["hi", "#ff8a5b"],
  "eng-starter-02": ["ballR", "#ffb067"],
  "eng-starter-03": ["cat", "#ff6b4a"],
  "eng-starter-04": ["n5", "#ffc44d"],
  "eng-starter-05": ["eye", "#7ec8ff"],
  "eng-starter-06": ["mom", "#ff8ad4"],
  "eng-starter-07": ["apple", "#ff5a5a"],
  "eng-starter-08": ["swoosh", "#4aa3ff"],
  "eng-starter-09": ["hat", "#ffc44d"],
  "eng-starter-10": ["dad", "#e07a62"],
  "lang-starter-01": ["mouth", "#ff6b8a"],
  "lang-starter-02": ["dog", "#ffb067"],
  "lang-starter-03": ["swR", "#ff5a5a"],
  "lang-starter-04": ["rice", "#f0b45a"],
  "lang-starter-05": ["sun", "#ffc44d"],
  "lang-starter-06": ["bar3", "#5c4036"],
  "lang-starter-07": ["big", "#4aa3ff"],
  "lang-starter-08": ["moon", "#c9b6ff"],
  "lang-starter-09": ["mountain", "#3dcb7a"],
  "lang-starter-10": ["bird", "#ff6b8a"],
  "life-starter-01": ["umbrella", "#4aa3ff"],
  "life-starter-02": ["soap", "#7ec8ff"],
  "life-starter-03": ["car", "#ff8a5b"],
  "life-starter-04": ["happy", "#ffc44d"],
  "life-starter-05": ["stop", "#ff5a5a"],
  "life-starter-06": ["tooth", "#7ec8ff"],
  "life-starter-07": ["toybox", "#c9895a"],
  "life-starter-08": ["plate", "#ffb067"],
  "life-starter-09": ["phone", "#3dcb7a"],
  "life-starter-10": ["hand", "#ffd0b8"],
  "math-life-01": ["appleY", "#ffc83d"],
  "math-life-02": ["bread", "#f0b45a"],
  "math-life-03": ["kidR", "#ff6b4a"],
  "math-life-04": ["clock", "#ff6b4a"],
  "math-life-05": ["blocks", "#4aa3ff"],
  "math-life-06": ["many", "#3dcb7a"],
  "math-life-07": ["candy", "#ff5a5a"],
  "math-life-08": ["kidB", "#4aa3ff"],
  "math-life-09": ["book", "#ffc44d"],
  "math-life-10": ["scale", "#7c6cf0"],
  "math-starter-01": ["n1", "#4aa3ff"],
  "math-starter-02": ["few", "#7ec8ff"],
  "math-starter-03": ["circle", "#ff6b4a"],
  "math-starter-04": ["long", "#ffc44d"],
  "math-starter-05": ["square", "#3dcb7a"],
  "math-starter-06": ["n8", "#4aa3ff"],
  "math-starter-07": ["n3", "#ff8a5b"],
  "math-starter-08": ["ballB", "#7c6cf0"],
  "math-starter-09": ["star", "#ffc44d"],
  "math-starter-10": ["triangle", "#2fba8a"],
};

const files = new Map();
function write(name, markup) {
  files.set(name, markup);
  fs.writeFileSync(path.join(outDir, name), markup.endsWith("\n") ? markup : `${markup}\n`);
}

write("nose.svg", icon(nose()));
write("plane.svg", icon(plane()));
write("dry.svg", icon(dry()));
write("stop.svg", icon(stop()));
write(
  "meal.svg",
  icon(`<g>${plate()}<g transform="translate(-12 -10) scale(0.34)">${apple("#ff5a5a")}</g><g transform="translate(12 -6) scale(0.34)">${bread()}</g></g>`),
);
write("clock.svg", icon(clock()));
for (const hour of [2, 5, 6, 7, 12]) write(`clock-${hour}.svg`, icon(clockFace(hour)));
for (let n = 1; n <= 12; n += 1) write(`num-${n}.svg`, icon(numeral(n, true), 88, 88, 0.7));
for (const [id, draw] of Object.entries(covers)) write(`${id}.svg`, draw());

for (const [id, [sprite, ring]] of Object.entries(themes)) {
  const draw = kit[sprite];
  if (!draw) throw new Error(`贴纸缺少零件 ${sprite}`);
  write(`sticker-${id}.svg`, sticker(draw(), ring));
}

const hashes = new Map();
for (const [name, markup] of files) {
  const digest = crypto.createHash("sha256").update(markup).digest("hex");
  const list = hashes.get(digest) ?? [];
  list.push(name);
  hashes.set(digest, list);
}
const dupes = [...hashes.values()].filter((names) => names.length > 1);
if (dupes.length) {
  console.error(dupes.map((names) => names.join(" = ")).join("\n"));
  throw new Error(`新插画有 ${dupes.length} 组完全相同`);
}
console.log(`新插画 ${files.size} 张`);
