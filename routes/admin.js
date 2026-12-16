// Resepsjon: innlogging, panel og utlogging
const router = require('express').Router();
const db = require('../database/db');
const log = require('../logging/logger');
const { hashPassword, verifyPassword, loginLimit, requireLogin } = require('../middleware/security');

// Brukes når brukernavnet ikke finnes, så svartiden blir lik
const dummy = hashPassword('finnes-ikke');

router.get('/', (req, res) => req.session.admin ? res.redirect('/resepsjon/panel') : res.render('login', { error: null }));

router.post('/', loginLimit, (req, res, next) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '').slice(0, 200);
  const user = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
  if (!verifyPassword(password, user?.password_hash || dummy) || !user) {
    log('INNLOGGING_FEILET', 'Feil brukernavn eller passord');
    return res.status(401).render('login', { error: 'Feil brukernavn eller passord.' });
  }
  // Ny session-ID etter innlogging hindrer session fixation
  req.session.regenerate(err => {
    if (err) return next(err);
    req.clearAttempts();
    req.session.admin = user.username;
    log('INNLOGGING', `${user.username} logget inn`);
    res.redirect('/resepsjon/panel');
  });
});

// CURRENT_TIMESTAMP er UTC og gjøres om til norsk tid
const norsk = (t, opt) => new Date(t.replace(' ', 'T') + 'Z').toLocaleString('nb-NO', { timeZone: 'Europe/Oslo', ...opt });
const allUsers = () => db.prepare('SELECT * FROM users ORDER BY id DESC').all();
const count = where => db.prepare(`SELECT COUNT(*) n FROM users ${where}`).get().n;

// Oversikt med nøkkeltall, søk og siste hendelser
router.get('/panel', requireLogin, (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 100);
  const users = allUsers()
    .filter(u => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()))
    .map(u => ({ ...u, time: norsk(u.created_at, { dateStyle: 'medium', timeStyle: 'short' }) }));
  res.render('panel', {
    users, q, admin: req.session.admin,
    stats: {
      'Registrerte totalt': count(''),
      'Siste 24 timer': count("WHERE created_at >= datetime('now', '-1 day')"),
      'Siste 7 dager': count("WHERE created_at >= datetime('now', '-7 days')")
    },
    logs: db.prepare('SELECT * FROM logs ORDER BY id DESC LIMIT 15').all()
  });
});

// Eksport til Excel. Apostrof hindrer at celler tolkes som formler.
router.get('/eksport', requireLogin, (req, res) => {
  const cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = allUsers().map(u => [u.name, u.email, norsk(u.created_at)].map(cell).join(';'));
  log('EKSPORT', `${req.session.admin} lastet ned listen`);
  res.attachment('registrerte.csv').send('\ufeff' + ['Navn;E-post;Registrert', ...rows].join('\r\n'));
});

router.post('/slett/:id', requireLogin, (req, res) => {
  const { changes } = db.prepare('DELETE FROM users WHERE id = ?').run(Number(req.params.id) || 0);
  if (changes) log('SLETTING', `${req.session.admin} slettet en registrering`);
  res.redirect('/resepsjon/panel');
});

router.post('/logg-ut', requireLogin, (req, res, next) => {
  const name = req.session.admin;
  req.session.destroy(err => {
    if (err) return next(err);
    log('UTLOGGING', `${name} logget ut`);
    res.clearCookie('sid').redirect('/resepsjon');
  });
});

module.exports = router;
