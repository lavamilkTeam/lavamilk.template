import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createContentService } from './index.js';

const dev = process.argv.includes('--dev');
const directory = process.env.CMS_DATA_DIR || (dev && join(homedir(), '.local', 'share', 'lavamilk-cms'));
if (!directory) throw Error('Set CMS_DATA_DIR to a persistent directory outside the web root');
mkdirSync(directory, { recursive: true, mode: 0o700 });
let adminToken = process.env.CMS_ADMIN_TOKEN;
if (dev && !adminToken) {
  const file = join(directory, 'admin-token');
  try { writeFileSync(file, randomBytes(32).toString('hex') + '\n', { flag: 'wx', mode: 0o600 }); }
  catch (e) { if (e.code !== 'EEXIST') throw e; }
  adminToken = readFileSync(file, 'utf8').trim();
  console.log('Local CMS publish key file:', file);
}
const service = createContentService({ filename: join(directory, 'content.sqlite'), adminToken,
  adminOrigin: process.env.CMS_ADMIN_ORIGIN || (dev && 'http://127.0.0.1:5175') });
const server = createServer(service.handler);
server.listen(Number(process.env.CMS_PORT || 8092), '127.0.0.1', () => console.log('CMS content service listening on', server.address().port));
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { service.close(); server.close(); });
