import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCollector, checkK6 } from './check-otel.mjs';
import { createChecks } from './check.mjs';

const runChecks = async checks => {
  for (const check of Object.values(checks)) await check();
};

test('Collector smoke checks the trace from its own direct API request and requester metrics', async () => {
  const server = 'http://mythical-server:4000';
  const calls = [];
  const record = (name, ...args) => calls.push([name, ...args]);
  await checkCollector({
    checks: {
      namesAt: async url => record('api', url),
      checkCrud: async url => { record('crud', url); return 'smoke-trace-id'; },
      checkTrace: async traceId => record('trace', traceId),
      checkMetric: async query => record('metric', query),
    },
    http: async url => record('ready', url),
    wait: runChecks,
  });
  assert.deepEqual(calls, [
    ['api', server + '/unicorn'],
    ['ready', 'http://tempo:3200/ready'],
    ['ready', 'http://mimir:9009/ready'],
    ['metric', 'mythical_danger_level_30s'],
    ['crud', server],
    ['trace', 'smoke-trace-id'],
  ]);
});

test('k6 smoke requires a positive sample for this run in Mimir', async () => {
  const project = 'mltp-smoke-123456789abc';
  const probe = result => checkK6(project, {
    checks: createChecks({ http: async rawUrl => {
      const url = new URL(rawUrl);
      assert.equal(url.origin + url.pathname, 'http://mimir:9009/prometheus/api/v1/query');
      assert.equal(url.searchParams.get('query'), 'k6_http_reqs_total{smoke_run="' + project + '"}');
      return JSON.stringify({ status: 'success', data: { result } });
    } }),
    wait: runChecks,
  });
  await probe([{ value: [123, '6'] }]);
  await assert.rejects(probe([]), /No positive sample/);
  await assert.rejects(checkK6('unrelated-run', { wait: runChecks }), /Expected an isolated smoke project name/);
});
