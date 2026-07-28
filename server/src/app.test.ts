import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';

describe('health', () => {
  it('exposes health endpoint', async () => {
    const app = createApp();
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const res = await fetch(`http://127.0.0.1:${port}/health`);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.service).toBe('devsync-api');
    server.close();
  });
});
