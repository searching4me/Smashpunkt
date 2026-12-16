// Offentlige sider og registrering
const router = require('express').Router();
const db = require('../database/db');
const log = require('../logging/logger');

router.get('/', (req, res) => res.render('hjem'));
router.get('/om-oss', (req, res) => res.render('om'));
router.get('/registrer', (req, res) => res.render('registrer', { errors: {}, values: {}, done: false }));

// Input valideres alltid på serveren, uansett hva nettleseren har sjekket
router.post('/registrer', (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const errors = {};
  if (name.length < 2 || name.length > 100 || !/^[\p{L}\p{M} .'-]+$/u.test(name)) errors.name = 'Skriv inn fullt navn (kun bokstaver).';
  if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email)) errors.email = 'Skriv inn en gyldig e-postadresse.';

  if (!Object.keys(errors).length) {
    try {
      // Spørsmålstegnene (parametere) beskytter mot SQL-injection
      db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run(name, email);
      log('REGISTRERING', 'Ny bruker registrert');
      return res.render('registrer', { errors, values: { name }, done: true });
    } catch (err) {
      if (!/UNIQUE/.test(err.message)) throw err;
      errors.email = 'E-postadressen er allerede registrert.';
    }
  }
  log('REGISTRERING_FEILET', 'Ugyldige eller dupliserte opplysninger');
  res.status(400).render('registrer', { errors, values: { name, email }, done: false });
});

module.exports = router;
