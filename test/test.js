// Enkel ende-til-ende-test mot en midlertidig database
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sp-')), 'test.db');
const db = require('../database/db');
const app = require('../app');
const { hashPassword } = require('../middleware/security');
db.prepare('INSERT INTO admins VALUES (?, ?)').run('test', hashPassword('testpassord123'));

const server = app.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  let cookie = '';
  async function call(url, data) {
    const res = await fetch(base + url, {
      method: data ? 'POST' : 'GET', redirect: 'manual', headers: { cookie },
      body: data && new URLSearchParams(data)
    });
    cookie = res.headers.get('set-cookie')?.split(';')[0] || cookie;
    return { status: res.status, text: await res.text() };
  }
  const token = async url => (await call(url)).text.match(/name="_csrf" value="(\w+)"/)[1];
  try {
    for (const url of ['/', '/om-oss', '/registrer', '/resepsjon', '/css/style.css', '/img/bane.svg'])
      assert.equal((await call(url)).status, 200, url);
    assert.equal((await call('/finnes-ikke')).status, 404);
    assert.equal((await call('/resepsjon/panel')).status, 302);
    let _csrf = await token('/registrer');
    assert.equal((await call('/registrer', { _csrf, name: '', email: 'x' })).status, 400);
    const user = { _csrf, name: 'Kari Nordmann', email: 'kari@example.no' };
    assert.equal((await call('/registrer', user)).status, 200);
    assert.equal((await call('/registrer', user)).status, 400);
    assert.equal((await call('/registrer', { ...user, _csrf: 'feil' })).status, 403);
    assert.equal((await call('/resepsjon', { _csrf, username: 'test', password: 'feil' })).status, 401);
    assert.equal((await call('/resepsjon', { _csrf, username: 'test', password: 'testpassord123' })).status, 302);
    const panel = await call('/resepsjon/panel');
    assert.match(panel.text, /Kari Nordmann/);
    _csrf = panel.text.match(/name="_csrf" value="(\w+)"/)[1];
    assert.match((await call('/resepsjon/eksport')).text, /Kari Nordmann/);
    assert.doesNotMatch((await call('/resepsjon/panel?q=zzz')).text, /kari@/);
    const id = db.prepare('SELECT id FROM users').get().id;
    assert.equal((await call(`/resepsjon/slett/${id}`, { _csrf })).status, 302);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM users').get().n, 0);
    assert.equal((await call('/resepsjon/logg-ut', { _csrf })).status, 302);
    assert.equal((await call('/resepsjon/panel')).status, 302);
    assert.ok(db.prepare('SELECT COUNT(*) n FROM logs').get().n >= 4);
    console.log('Alle tester bestått');
  } catch (err) { console.error(err); process.exitCode = 1; }
  server.close();
});
