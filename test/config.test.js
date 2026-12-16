import test from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config/config.js';

test('default configuration is loaded', () => {
  assert.equal(config.botName, 'AnimeBot');
  assert.equal(config.commandPrefix, '.');
  assert.equal(typeof config.logLevel, 'string');
});

test('command prefix is short', () => {
  assert.ok(config.commandPrefix.length >= 1 && config.commandPrefix.length <= 3);
});
