import test from 'node:test';
import assert from 'node:assert/strict';
import process from 'node:process';

const originalEnvironment = {
  NODE_ENV: process.env.NODE_ENV,
  REGISTER_RATE_LIMIT: process.env.REGISTER_RATE_LIMIT,
  TRUST_PROXY: process.env.TRUST_PROXY,
  CORS_ORIGINS: process.env.CORS_ORIGINS,
  FRONTEND_URL: process.env.FRONTEND_URL,
};

process.env.NODE_ENV = 'test';
process.env.REGISTER_RATE_LIMIT = '1';
process.env.TRUST_PROXY = '';
delete process.env.CORS_ORIGINS;
delete process.env.FRONTEND_URL;

const { default: app, shouldSkipApiRateLimit } = await import('../app.js');

for (const [key, value] of Object.entries(originalEnvironment)) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

test('API responses include security headers without enabling development HSTS', async t => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise(resolve => server.once('listening', resolve));

  const url = `http://127.0.0.1:${server.address().port}/api/not-found`;
  const response = await fetch(url, { headers: { Origin: 'http://localhost:5174' } });

  assert.equal(response.status, 404);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.match(response.headers.get('content-security-policy'), /default-src 'none'/);
  assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(response.headers.get('strict-transport-security'), null);
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5174');

  const blockedOrigin = await fetch(url, { headers: { Origin: 'https://unlisted.example' } });
  assert.equal(blockedOrigin.status, 403);

  const oversized = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value: 'x'.repeat(1024 * 1024) }),
  });
  assert.equal(oversized.status, 413);
});

test('registration is rate-limited and proxy forwarding is disabled by default', async t => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise(resolve => server.once('listening', resolve));
  assert.equal(app.get('trust proxy'), false);

  const url = `http://127.0.0.1:${server.address().port}/api/auth/register`;
  const first = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  const second = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  const body = await second.json();

  assert.equal(first.status, 400);
  assert.equal(second.status, 429);
  assert.equal(body.success, false);
  assert.equal(body.data, null);
  assert.equal(body.errors[0].field, 'email');
});

test('API-wide rate limiting exempts the Daraja callback path', () => {
  assert.equal(shouldSkipApiRateLimit({ path: '/payments/mpesa/callback' }), true);
  assert.equal(shouldSkipApiRateLimit({ path: '/payments/property-payments/id/stk-query' }), false);
});
