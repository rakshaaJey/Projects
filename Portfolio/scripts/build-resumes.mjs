// Generates the downloadable resume PDFs in public/resumes from src/data/resumes.ts, so the
// files always match the tabs in the resume window. Run after editing that data:
//
//   node scripts/build-resumes.mjs
//
// Needs Node 22.18+ (it imports the .ts data file directly) and Chrome or Edge for printing;
// set CHROME_PATH if the browser is not in one of the usual places.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { RESUMES, RESUME_CONTACT, RESUME_EDUCATION, RESUME_NAME } from "../src/data/resumes.ts";

const OUT_DIR = fileURLToPath(new URL("../public/resumes/", import.meta.url));

const browser = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));
if (!browser) {
  console.error("No Chrome or Edge found. Set CHROME_PATH to the browser's executable.");
  process.exit(1);
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Title and organisation share a line to save space; the dates sit at the right edge.
const entry = (e) => `
  <div class="entry">
    <div class="row"><div><strong>${esc(e.title)}</strong> <span class="sub">· ${esc(e.sub)}</span></div><span class="dates">${esc(e.dates)}</span></div>
    ${e.detail ? `<div>${esc(e.detail)}</div>` : ""}
    ${e.bullets.length ? `<ul>${e.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
  </div>`;

const section = (heading, body) => `<section><h2>${esc(heading)}</h2>${body}</section>`;

const page = (resume) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(RESUME_NAME)} - ${esc(resume.tab)} Resume</title>
<style>
  @page { size: Letter; margin: 0.5in 0.6in; }
  body { margin: 0; color: #000; font: 10.25pt/1.22 "Times New Roman", Times, serif; }
  h1 { margin: 0; font-size: 22pt; text-align: center; }
  .contact { margin: 2pt 0 0; text-align: center; }
  a { color: #000; }
  h2 { margin: 9pt 0 4pt; padding-bottom: 1pt; font-size: 12pt; font-weight: normal; font-variant: small-caps; letter-spacing: 0.03em; border-bottom: 0.75pt solid #000; }
  .entry { margin: 0 0 5pt 8pt; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; gap: 12pt; }
  .dates { flex: none; white-space: nowrap; }
  .sub { font-style: italic; }
  ul { margin: 2pt 0 0; padding-left: 16pt; }
  li { margin-bottom: 1pt; }
  .skills { margin: 0 0 0 8pt; }
</style>
</head>
<body>
<h1>${esc(RESUME_NAME)}</h1>
<p class="contact">${RESUME_CONTACT.map((c) => `<a href="${esc(c.href)}">${esc(c.label)}</a>`).join(" | ")}</p>
${section("Education", RESUME_EDUCATION.map(entry).join(""))}
${section("Skills", `<p class="skills">${resume.skills.map(([l, v]) => `<strong>${esc(l)}:</strong> ${esc(v)}`).join("<br>")}</p>`)}
${resume.sections.map((s) => section(s.heading, s.entries.map(entry).join(""))).join("")}
</body>
</html>`;

// Every experience and project is meant to carry at least two bullet points.
const thin = RESUMES.flatMap((r) => r.sections.flatMap((sec) => sec.entries.filter((e) => e.bullets.length < 2).map((e) => `${r.tab}: ${e.title}`)));
if (thin.length) {
  console.error(`Fewer than two bullet points:\n  ${thin.join("\n  ")}`);
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
const work = mkdtempSync(join(tmpdir(), "resumes-"));
const overflow = [];
try {
  for (const resume of RESUMES) {
    const html = join(work, `${resume.id}.html`);
    const pdf = join(OUT_DIR, resume.file);
    writeFileSync(html, page(resume));
    execFileSync(
      browser,
      ["--headless=new", "--disable-gpu", `--user-data-dir=${join(work, "profile")}`, "--no-pdf-header-footer", `--print-to-pdf=${pdf}`, pathToFileURL(html).href],
      { stdio: "ignore", timeout: 60000 },
    );
    if (!existsSync(pdf)) throw new Error(`Printing ${resume.file} produced no file.`);
    // Each /Type /Page object is one page; the resumes are meant to fit on exactly one.
    const pages = (readFileSync(pdf).toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    console.log(`wrote public/resumes/${resume.file} (${pages} page${pages === 1 ? "" : "s"})`);
    if (pages !== 1) overflow.push(resume.tab);
  }
  // PDFs for versions that no longer exist would otherwise stay downloadable.
  for (const f of readdirSync(OUT_DIR)) {
    if (f.endsWith(".pdf") && !RESUMES.some((r) => r.file === f)) {
      rmSync(join(OUT_DIR, f));
      console.log(`removed public/resumes/${f}`);
    }
  }
  if (overflow.length) {
    console.error(`Not one page: ${overflow.join(", ")}. Trim those versions in src/data/resumes.ts.`);
    process.exitCode = 1;
  }
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5 });
}
