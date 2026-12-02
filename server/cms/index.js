// One dedicated content service owns the SQLite file and the live event stream.
import { createHash, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { documentErrors, newDocument } from '../../shared/site-config/content.ts';

const bodyLimit = 512 * 1024;
const digest = value => createHash('sha256').update(value).digest();

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(data));
}

export function createContentService({ filename, adminToken, adminOrigin }) {
  if (!adminToken || adminToken.length < 24 || new URL(adminOrigin).origin !== adminOrigin) throw Error('Invalid CMS admin configuration');
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS publication (id INTEGER PRIMARY KEY CHECK (id=1), revision INTEGER NOT NULL, publishedAt TEXT, document TEXT NOT NULL)');
  db.prepare('INSERT OR IGNORE INTO publication VALUES (1, 0, NULL, ?)').run(JSON.stringify(newDocument()));
  const read = db.prepare('SELECT revision, publishedAt, document FROM publication WHERE id=1');
  const update = db.prepare('UPDATE publication SET revision=revision+1,publishedAt=?,document=? WHERE id=1 AND revision=?');
  const version = db.prepare('SELECT revision FROM publication WHERE id=1');
  const clients = new Set();
  const key = digest('Bearer ' + adminToken);
  function event(revision) { return 'data: ' + revision + '\n\n'; }
  const timer = setInterval(() => { for (const client of clients) client.write(': heartbeat\n\n'); }, 20000);
  timer.unref();
  async function handler(req, res) {
    try {
      const path = req.url.split('?')[0];
      if (req.method === 'GET' && path === '/api/site-content') {
        const row = read.get();
        return json(res, 200, { ...row, document: JSON.parse(row.document) });
      }
      if (req.method === 'GET' && path === '/api/site-content/events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
        clients.add(res);
        res.once('close', () => clients.delete(res));
        res.write(event(version.get().revision));
        return;
      }
      if (path !== '/api/site-content/publish' || req.method !== 'POST') return json(res, 404, { error: '接口不存在。' });
      if (req.headers.origin !== adminOrigin) return json(res, 403, { error: '发布来源不匹配。' });
      if (!timingSafeEqual(digest(req.headers.authorization || ''), key)) return json(res, 401, { error: '请输入管理员发布密钥。' });
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res, 415, { error: '需要 JSON。' });
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > bodyLimit) return json(res, 413, { error: '发布内容过大。' });
        chunks.push(chunk);
      }
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString()); } catch { return json(res, 400, { error: 'JSON 格式有误。' }); }
      if (!Number.isSafeInteger(body?.revision) || body.revision < 0) return json(res, 400, { error: '缺少草稿的基础版本。' });
      const errors = documentErrors(body.document);
      if (errors.length) return json(res, 422, { error: errors.join(' ') });
      const publishedAt = new Date().toISOString();
      const changed = update.run(publishedAt, JSON.stringify(body.document), body.revision);
      if (!changed.changes) return json(res, 409, { error: '已有更新版本。请先恢复已发布内容，再合并修改。' });
      const revision = body.revision + 1;
      for (const client of clients) client.write(event(revision));
      return json(res, 200, { revision, publishedAt });
    } catch {
      if (!res.headersSent && !res.destroyed) json(res, 503, { error: '内容服务暂不可用。' });
    }
  }
  return { handler, close() { clearInterval(timer); for (const client of clients) client.end(); db.close(); } };
}
