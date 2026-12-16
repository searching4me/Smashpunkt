// Lagrer hendelser i loggtabellen (norsk tid). Send aldri inn passord eller hemmeligheter.
const db = require('../database/db');
const insert = db.prepare('INSERT INTO logs (date, time, type, description) VALUES (?, ?, ?, ?)');

module.exports = function log(type, description) {
  const [date, time] = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Oslo' }).split(' ');
  try { insert.run(date, time, type, description); }
  catch (err) { console.error('Kunne ikke logge:', err.message); }
};
