// Generates seed faces from FACE-PROMPTS.md via Pollinations.ai (free, no key).
// free tier: 1 image / 45s per IP and a watermark, so this waits 50s between images and
// saves the raw (watermarked) images. run cropFaces.py afterwards to strip the watermark.
//
// usage (from the backend root):
//   node scripts/genFaces.js scripts/FACE-PROMPTS.md scripts/face-raw [male/01 female/07 ...] [--force]
//   python scripts/cropFaces.py scripts/face-raw "../CommitHub Frontend/commithub-frontend/public/seed-faces"
// with no ids, generates every face missing from the raw dir. listing ids regenerates them.
// SUFFIX env var is appended to every prompt, e.g. to push for more realistic faces:
//   SUFFIX=", realistic skin texture, natural proportions, not doll-like" node scripts/genFaces.js ...
const fs = require("fs");
const path = require("path");

const [mdPath, outDir, ...rest] = process.argv.slice(2);
const force = rest.includes("--force");
const only = rest.filter((a) => a !== "--force");

const md = fs.readFileSync(mdPath, "utf8");
const faces = [];
let gender = null;
const re = /^## (Men|Women)|^\*\*(\d+)\*\*.*?\n+```\n([\s\S]*?)\n```/gm;
for (const m of md.matchAll(re)) {
  if (m[1]) gender = m[1] === "Men" ? "male" : "female";
  else faces.push({ id: `${gender}/${m[2]}`, prompt: m[3].trim() });
}
if (faces.length !== 50) throw new Error(`expected 50 prompts, parsed ${faces.length}`);

const todo = faces.filter((f) => {
  if (only.length) return only.includes(f.id);
  return force || !fs.existsSync(path.join(outDir, f.id + ".jpg"));
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const fetchOne = async (face, attempt) => {
  const seed = Math.floor(Math.random() * 1e9);
  const p = face.prompt + (process.env.SUFFIX || "");
  const url =
    `https://image.pollinations.ai/prompt/${encodeURIComponent(p)}` +
    `?width=512&height=512&model=flux&nologo=true&private=true&seed=${seed}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(180000) });
  const type = res.headers.get("content-type") || "";
  if (!res.ok || !type.startsWith("image/")) throw new Error(`HTTP ${res.status} ${type}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 5000) throw new Error(`suspiciously small (${buf.length} B)`);
  return buf;
};

(async () => {
  let failed = [];
  for (const face of todo) {
    let ok = false;
    for (let attempt = 1; attempt <= 4 && !ok; attempt++) {
      try {
        const buf = await fetchOne(face, attempt);
        const file = path.join(outDir, face.id + ".jpg");
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, buf);
        console.log(`ok   ${face.id}  ${(buf.length / 1024).toFixed(0)} KB`);
        ok = true;
      } catch (e) {
        console.log(`fail ${face.id} attempt ${attempt}: ${e.message}`);
        await sleep(50000);
      }
    }
    if (!ok) failed.push(face.id);
    await sleep(50000); // free tier: 1 image / 45s per IP
  }
  console.log(`\ndone: ${todo.length - failed.length}/${todo.length}` + (failed.length ? `  failed: ${failed.join(" ")}` : ""));
})();
