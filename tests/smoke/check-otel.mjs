import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createChecks, request, waitForChecks } from './check.mjs';

export async function checkCollector({ checks = createChecks(), http = request, wait = waitForChecks } = {}) {
  const server = 'http://mythical-server:4000';
  // This stack has no Alloy. Wait until the Collector has scraped and
  // forwarded a real metric before sending the request we will trace.
  await wait({
    'API ready': () => checks.namesAt(server + '/unicorn'),
    'Tempo ready': () => http('http://tempo:3200/ready'),
    'Mimir ready': () => http('http://mimir:9009/ready'),
    'Collector forwarded requester metrics to Mimir': () => checks.checkMetric('mythical_danger_level_30s'),
  }, 180000);

  const traceId = await checks.checkCrud(server);
  await wait({
    'Collector forwarded the smoke trace to Tempo': () => checks.checkTrace(traceId),
  }, 180000);
}

export async function checkK6(project, { checks = createChecks(), wait = waitForChecks } = {}) {
  assert.match(project ?? '', /^mltp-smoke-[0-9a-f]{12}$/, 'Expected an isolated smoke project name');
  await wait({
    'k6 remote-wrote this run to Mimir': () => checks.checkMetric(`k6_http_reqs_total{smoke_run="${project}"}`),
  }, 60000);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [mode, project] = process.argv.slice(2);
  (async () => {
    if (mode === 'collector') await checkCollector();
    else if (mode === 'k6') await checkK6(project);
    else throw new Error('Expected collector or k6');
  })().catch(error => {
    console.error(`FAIL: ${error.message}`);
    process.exitCode = 1;
  });
}
