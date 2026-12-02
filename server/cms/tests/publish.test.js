import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createContentService } from '../index.js';

test('publication is authenticated, validated, atomic against stale writers, and survives restart', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'cms-test-'));
  const config = { filename: join(directory, 'site.sqlite'), adminOrigin: 'http://editor.test', adminToken: 'isolated-test-publication-key' };
  async function open() {
    const app = createContentService(config);
    const server = createServer(app.handler);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    return { url: 'http://127.0.0.1:' + server.address().port + '/api/site-content',
      async close() { app.close(); await new Promise(resolve => server.close(resolve)); } };
  }
  let endpoint = await open();
  try {
    const { document } = await (await fetch(endpoint.url)).json();
    const headers = { 'Content-Type': 'application/json', Origin: config.adminOrigin, Authorization: 'Bearer ' + config.adminToken };
    const send = (snapshot, options = {}) => fetch(endpoint.url + '/publish', { method: 'POST', headers: { ...headers, ...options }, body: JSON.stringify({ revision: 0, document: snapshot }) });
    assert.equal((await send(document, { Authorization: '' })).status, 401);
    assert.equal((await send(document, { Origin: 'http://other.test' })).status, 403);
    assert.equal((await send({ ...document, links: {} })).status, 422);
    document.text.en['content.site.heroTitle'] = 'Persisted title';
    const responses = await Promise.all([send(document), send(document)]);
    assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
    await endpoint.close();
    endpoint = await open();
    const current = await (await fetch(endpoint.url)).json();
    assert.equal(current.revision, 1);
    assert.equal(current.document.text.en['content.site.heroTitle'], 'Persisted title');
  } finally { await endpoint.close(); await rm(directory, { recursive: true, force: true }); }
});
