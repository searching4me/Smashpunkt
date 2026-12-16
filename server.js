// Starter serveren og logger oppstart og stopp
const fs = require('node:fs');
if (fs.existsSync('.env')) process.loadEnvFile('.env');
const app = require('./app');
const log = require('./logging/logger');

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, err => {
  if (err) {
    log('SERVERFEIL', `Kunne ikke starte: ${err.code}`);
    console.error(`Kunne ikke starte (${err.code}). Er porten ${port} i bruk?`);
    process.exit(1);
  }
  log('SERVER_START', `Port ${port}`);
  console.log(`Smashpunkt kjører på http://localhost:${port}`);
});

// SIGBREAK og SIGHUP dekker lukking av vindu på Windows
for (const signal of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) {
  process.once(signal, () => {
    log('SERVER_STOPP', signal);
    server.close();
    process.exit(0);
  });
}
process.on('uncaughtException', err => { log('SERVERFEIL', err.name); console.error(err); process.exit(1); });
