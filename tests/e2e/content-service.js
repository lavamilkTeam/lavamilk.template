import { createServer } from 'node:http';
import { createContentService } from '../../server/cms/index.js';

const app = createContentService({ filename: ':memory:', adminToken: 'browser-fixture-only-publish-key', adminOrigin: 'http://127.0.0.1:4173' });
createServer(app.handler).listen(4182, '127.0.0.1');
