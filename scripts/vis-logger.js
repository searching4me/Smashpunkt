// Viser de 100 nyeste loggoppføringene
const db = require('../database/db');
console.table(db.prepare('SELECT date, time, type, description FROM logs ORDER BY id DESC LIMIT 100').all());
