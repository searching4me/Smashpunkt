// Setter opp Express: sikkerhet, sessions, ruter og feilsider
const express = require('express');
const session = require('express-session');
const crypto = require('node:crypto');
const path = require('node:path');
const log = require('./logging/logger');
const { csrf } = require('./middleware/security');

const app = express();
app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use((req, res, next) => {
  res.set({ 'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'", 'X-Content-Type-Options': 'nosniff' });
  res.locals.path = req.path;
  next();
});
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
// Cookien inneholder bare en signert ID; selve dataene ligger på serveren
app.use(session({
  name: 'sid',
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 1000 }
}));
app.use(csrf);
app.use('/', require('./routes/public'));
app.use('/resepsjon', require('./routes/admin'));

app.use((req, res) => res.status(404).render('feil', { title: 'Fant ikke siden', message: 'Ballen gikk utenfor banen. Siden finnes ikke.' }));
// Felles feilhåndtering: tekniske detaljer vises aldri til besøkende
app.use((err, req, res, next) => {
  const database = err.code === 'ERR_SQLITE_ERROR';
  log(database ? 'DATABASEFEIL' : 'SERVERFEIL', `${req.method} ${req.path}: ${err.name}`);
  res.locals.path ||= '';
  res.status(err.status || 500).render('feil', {
    title: 'Noe gikk galt',
    message: database ? 'Vi får ikke kontakt med databasen. Prøv igjen senere.' : 'Prøv igjen om litt.'
  });
});

module.exports = app;
