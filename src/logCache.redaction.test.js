/* eslint-disable no-undef, no-console */
import http from 'node:http';
import { inspect } from 'node:util';

import { getLogCache, logCacheEmitter } from './logCache.js';

const username = 'redaction-user';
const password = 'redaction-secret-api-key';
const basicAuth = Buffer.from(`${username}:${password}`).toString('base64');
const logLine = 'redaction-test-log-line';

const testLog = {
  stream: { service: 'test', level: 'info', label: 'test' },
  values: ['1683769662427000000', logLine],
};

// loki rejecting the push
const server = http.createServer((req, res) => {
  req.resume();
  res.writeHead(401);
  res.end('nope');
});

const originalConsoleError = console.error;
let errorCalls = [];

beforeAll(async () => {
  await new Promise((resolve) => { server.listen(0, resolve); });

  logCacheEmitter.emit('instantiate', {
    url: `http://localhost:${server.address().port}`,
    logCacheLimit: 1,
    username,
    password,
  });

  console.error = (...args) => { errorCalls.push(args); };
});

afterAll(() => {
  console.error = originalConsoleError;
  server.close();
});

async function waitForErrorLog () {
  for (let i = 0; i < 50 && errorCalls.length === 0; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => { setTimeout(resolve, 50); });
  }
}

test('a failed push logs the status but no credentials or log contents', async () => {
  errorCalls = [];

  logCacheEmitter.emit('log', testLog);

  await waitForErrorLog();

  expect(errorCalls).toHaveLength(1);

  // inspect with no depth limit so nothing nested can hide
  const printed = inspect(errorCalls, { depth: null, showHidden: true });

  expect(printed).toContain('401');
  expect(printed).not.toContain(password);
  expect(printed).not.toContain(basicAuth);
  expect(printed).not.toContain(username);
  expect(printed).not.toContain(logLine);
});

test('a failed push puts the logs back in the cache', () => {
  expect(getLogCache()).toMatchObject([testLog]);
});
