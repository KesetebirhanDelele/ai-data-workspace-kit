#!/usr/bin/env node
/* Workspace check for the AI Data Workspace Kit.
 * Run from the repository folder:  node tools/check-workspace.js
 * Prints PASS / WARN / FAIL per item. Never prints secrets: it only checks that files exist. */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let fails = 0, warns = 0;
const line = (status, item, msg) => {
  if (status === 'FAIL') fails++;
  if (status === 'WARN') warns++;
  console.log(`${status.padEnd(4)}  ${item}${msg ? '  ' + msg : ''}`);
};
const run = (cmd) => {
  try { return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'], cwd: ROOT }).toString().trim(); }
  catch { return null; }
};
const major = (v) => { const m = /(\d+)\.(\d+)/.exec(v || ''); return m ? [Number(m[1]), Number(m[2])] : null; };

console.log('AI Data Workspace Kit: workspace check\n');

// 1. Git
const git = run('git --version');
git ? line('PASS', 'Git', git) : line('FAIL', 'Git', 'not found. Install it (setup step 2).');
const gname = run('git config user.name'), gmail = run('git config user.email');
gname && gmail ? line('PASS', 'Git identity', 'name and email are set')
  : line('FAIL', 'Git identity', 'run git config --global user.name / user.email (setup step 2).');
run('git rev-parse --show-toplevel') ? line('PASS', 'Git repository', 'this folder is a repository')
  : line('FAIL', 'Git repository', 'open the cloned kit folder (setup step 5).');

// 2. Node
const nv = major(process.version);
nv && nv[0] >= 22 ? line('PASS', 'Node.js', process.version)
  : nv && nv[0] >= 20 ? line('WARN', 'Node.js', `${process.version}. Works for the kit scripts; some tool connections (for example Tableau) need 22 or later.`)
  : line('FAIL', 'Node.js', `${process.version}. Install Node.js 22 LTS (setup step 3).`);
run('npx --version') ? line('PASS', 'npx', 'available') : line('FAIL', 'npx', 'not found. Reinstall Node.js.');

// 3. Python
const py = run('python --version') || run('python3 --version') || run('py --version');
const pv = major(py);
if (!pv) line('FAIL', 'Python', 'not found. Install Python 3.12 (setup step 4).');
else if (pv[0] === 3 && pv[1] >= 10 && pv[1] <= 12) line('PASS', 'Python', py);
else if (pv[0] === 3 && pv[1] > 12) line('WARN', 'Python', `${py}. Fine for the kit; dbt and some cloud tools may need 3.12. Install 3.12 alongside if a stack guide asks for it.`);
else line('FAIL', 'Python', `${py}. Install Python 3.12.`);

// 4. Kit files
for (const f of ['AGENTS.md', 'CLAUDE.md', 'BUILD-KIT.md', 'templates', 'stacks', 'preview-template/index.html']) {
  fs.existsSync(path.join(ROOT, f)) ? line('PASS', `Kit file ${f}`, '')
    : line('FAIL', `Kit file ${f}`, 'missing. Re-clone the kit.');
}

// 5. Secret safety: .env must be ignored
const ign = run('git check-ignore .env');
ign ? line('PASS', 'Secret safety', '.env files are ignored by Git')
  : line('FAIL', 'Secret safety', '.env is not ignored. Add ".env" to .gitignore before storing any credentials.');

// 6. Starting point: a job description or a short prompt (fill in one)
const wordsBelow = (rel, marker) => {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) return null;
  const body = fs.readFileSync(p, 'utf8').split(marker)[1] || '';
  return body.replace(/<!--[\s\S]*?-->/g, '').trim().split(/\s+/).filter(Boolean).length;
};
const jdWords = wordsBelow('job-description/JOB_DESCRIPTION.md', '<!-- PASTE BELOW THIS LINE -->');
const prWords = wordsBelow('job-description/PROJECT_PROMPT.md', '<!-- WRITE YOUR PROMPT BELOW THIS LINE -->');
if (jdWords === null) line('FAIL', 'Starting point', 'job-description/JOB_DESCRIPTION.md is missing. Re-clone the kit.');
else if (prWords === null) line('FAIL', 'Starting point', 'job-description/PROJECT_PROMPT.md is missing. Re-clone the kit.');
else {
  const jd = jdWords >= 80, pr = prWords >= 5;
  if (jd && pr) line('WARN', 'Starting point', `both files are filled in (job description ${jdWords} words, prompt ${prWords} words). The build will ask which to use; empty the other to skip the question.`);
  else if (jd) line('PASS', 'Starting point', `job description mode (${jdWords} words pasted)`);
  else if (pr) line('PASS', 'Starting point', `prompt mode (${prWords} words). The build writes a draft brief first.`);
  else line('WARN', 'Starting point', `nothing to build from yet. Paste a job description (80+ words, now ${jdWords}) or write a short prompt (setup step 9) before running the build.`);
}

// 7. Previous progress
const prog = path.join(ROOT, 'my-kit', 'PROGRESS.md');
fs.existsSync(prog) ? line('PASS', 'Build progress', 'my-kit/PROGRESS.md found: a build is under way')
  : line('PASS', 'Build progress', 'no build yet (my-kit/ will be created by the build file)');

console.log(`\n${fails ? fails + ' FAIL' : 'No FAIL'}, ${warns} WARN.`);
console.log(fails ? 'Fix the FAIL lines, then run this again.' : 'Workspace is ready.');
process.exit(fails ? 1 : 0);
