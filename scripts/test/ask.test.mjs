import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { autoSubmitAllowed } = require('../../assets/js/ask.js');

const ORIGIN = 'https://violaris.org';

test('auto-submits when arriving from the same site', () => {
  assert.equal(autoSubmitAllowed('https://violaris.org/', ORIGIN), true);
  assert.equal(autoSubmitAllowed('https://violaris.org/now/', ORIGIN), true);
});

test('does not auto-submit from another site, a lookalike, or no referrer', () => {
  assert.equal(autoSubmitAllowed('https://evil.example/', ORIGIN), false);
  assert.equal(autoSubmitAllowed('https://violaris.org.evil.example/', ORIGIN), false);
  assert.equal(autoSubmitAllowed('', ORIGIN), false);
  assert.equal(autoSubmitAllowed(undefined, ORIGIN), false);
  assert.equal(autoSubmitAllowed('not a url', ORIGIN), false);
});
