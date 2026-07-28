import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { createSocketServer } from './socket/index.js';

const app = createApp();
const server = http.createServer(app);
createSocketServer(server);

server.listen(env.PORT, () => {
  console.log(`DevSync API listening on http://localhost:${env.PORT}`);
  console.log(`Client origin: ${env.CLIENT_URL}`);
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
