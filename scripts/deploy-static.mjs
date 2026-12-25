#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const help = `Usage: npm run deploy -- [--host user@server --path /home/user/public_html] [--dry-run]

Sans destination : vérifie, construit et crée build/the-christmas-thread-static.zip.
Avec destination : publie out/ par SSH avec rsync (sans supprimer les fichiers distants).
Variables possibles : DEPLOY_HOST et DEPLOY_PATH. Authentification SSH habituelle.`;
function fail(message) { console.error(message); process.exit(1); }
function run(command, params, cwd = root) {
  const result = spawnSync(command, params, { cwd, stdio: 'inherit', shell: false });
  if (result.error) fail(`${command}: ${result.error.message}`);
  if (result.status !== 0) process.exit(result.status ?? 1);
}
let host = process.env.DEPLOY_HOST;
let destination = process.env.DEPLOY_PATH;
let dryRun = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--help') { console.log(help); process.exit(0); }
  if (args[i] === '--dry-run') dryRun = true;
  else if (args[i] === '--host') host = args[++i] || fail('--host requiert une valeur.');
  else if (args[i] === '--path') destination = args[++i] || fail('--path requiert une valeur.');
  else fail(`Option inconnue : ${args[i]}\n${help}`);
}
if (Boolean(host) !== Boolean(destination)) fail('Fournir ensemble --host et --path.');
if (host && !/^[a-zA-Z0-9_.-]+@[a-zA-Z0-9.-]+$/.test(host)) fail('Hôte attendu : utilisateur@serveur.');
if (destination && (!/^\/[a-zA-Z0-9_./-]+$/.test(destination) || destination === '/' || destination.split('/').includes('..'))) {
  fail('Utiliser un chemin absolu de publication, sans espaces ni segments « .. ».');
}
run('npm', ['run', 'typecheck']);
run('npm', ['run', 'build']);
for (const file of ['index.html', '.htaccess']) {
  if (!existsSync(path.join(root, 'out', file))) fail(`Export incomplet : ${file} absent.`);
}
writeFileSync(path.join(root, 'out', '.nojekyll'), '');
mkdirSync(path.join(root, 'build'), { recursive: true });
const archive = path.join(root, 'build', 'the-christmas-thread-static.zip');
// Python's standard library includes hidden files and avoids stale entries in an old ZIP.
run('python3', ['-c', 'import shutil,sys; shutil.make_archive(sys.argv[1], "zip", sys.argv[2])', archive.slice(0, -4), path.join(root, 'out')]);
console.log(`\nSite statique prêt : ${archive}`);
if (host) {
  run('rsync', ['-azv', '--delay-updates', ...(dryRun ? ['--dry-run'] : []), `${path.join(root, 'out')}/`, `${host}:${destination}/`]);
  console.log(dryRun ? 'Simulation terminée ; aucun fichier distant modifié.' : 'Publication statique terminée.');
} else {
  console.log('Pour publier par SSH, ajouter --host utilisateur@serveur --path /home/utilisateur/public_html.');
}
