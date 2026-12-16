// Oppretter resepsjonsbrukeren (eller bytter passord). Kun hashen lagres.
const readline = require('node:readline');
const { Writable } = require('node:stream');
const db = require('../database/db');
const log = require('../logging/logger');
const { hashPassword } = require('../middleware/security');

let hidden = false; // skjuler tegnene mens passordet skrives
const output = new Writable({ write(chunk, enc, done) { if (!hidden) process.stdout.write(chunk); done(); } });
const rl = readline.createInterface({ input: process.stdin, output, terminal: !!process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();

(async () => {
  process.stdout.write('Brukernavn: ');
  const username = ((await lines.next()).value || '').trim();
  process.stdout.write('Passord (minst 10 tegn): ');
  hidden = true;
  const password = (await lines.next()).value || '';
  rl.close();
  if (!username || password.length < 10) {
    console.error('\nBrukernavn mangler eller passordet er for kort.');
    process.exit(1);
  }
  db.prepare('INSERT INTO admins VALUES (?, ?) ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash')
    .run(username, hashPassword(password));
  log('SYSTEM', `Resepsjonsbruker lagret: ${username}`);
  console.log('\nBrukeren er lagret.');
})();
