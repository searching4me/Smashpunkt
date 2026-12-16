const crypto = require('node:crypto');
const log = require('../logging/logger');

// Passord hashes med scrypt og et tilfeldig salt
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
}
// timingSafeEqual hindrer at svartiden røper noe om passordet
function verifyPassword(password, stored) {
  const hash = hashPassword(password, stored.split(':')[0]);
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(stored));
}

// CSRF: hvert skjema må sende med en hemmelig kode fra brukerens session
function csrf(req, res, next) {
  if (req.method === 'POST') {
    if (!req.session.csrf || req.body?._csrf !== req.session.csrf) {
      log('SIKKERHET', 'Ugyldig skjemakode avvist');
      return res.status(403).render('feil', { title: 'Skjemaet er utløpt', message: 'Last siden på nytt og prøv igjen.' });
    }
  }
  req.session.csrf ||= crypto.randomBytes(24).toString('hex');
  res.locals.csrf = req.session.csrf;
  next();
}

// Maks 5 innloggingsforsøk per IP-adresse hvert 15. minutt
const attempts = new Map();
function loginLimit(req, res, next) {
  const now = Date.now();
  let a = attempts.get(req.ip);
  if (!a || now > a.reset) a = { count: 0, reset: now + 15 * 60 * 1000 };
  if (a.count >= 5) {
    log('INNLOGGING_BLOKKERT', 'For mange forsøk');
    return res.status(429).render('login', { error: 'For mange forsøk. Vent 15 minutter.' });
  }
  a.count++;
  attempts.set(req.ip, a);
  req.clearAttempts = () => attempts.delete(req.ip);
  next();
}

// Slipper bare innloggede videre
function requireLogin(req, res, next) {
  if (!req.session.admin) return res.redirect('/resepsjon');
  res.set('Cache-Control', 'no-store');
  next();
}

module.exports = { hashPassword, verifyPassword, csrf, loginLimit, requireLogin };
