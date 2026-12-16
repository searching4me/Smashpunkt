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

router.get('/panel', requireLogin, (req, res) => {
  // CURRENT_TIMESTAMP er UTC og gjøres om til norsk tid
  const users = db.prepare('SELECT * FROM users ORDER BY id DESC').all().map(u => ({
    ...u, time: new Date(u.created_at.replace(' ', 'T') + 'Z').toLocaleString('nb-NO', { timeZone: 'Europe/Oslo' })
  }));
  res.render('panel', { users, admin: req.session.admin });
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
