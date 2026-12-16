import { beforeEach, expect, test, vi } from 'vitest';
import * as core from '@actions/core';

import config from '../src/config-loader';
import { AutoUpdater } from '../src/autoupdater';
import { Output } from '../src/Output';
import { Router } from '../src/router';
import type { WebhookEvent } from '@octokit/webhooks-types/schema';

vi.mock('../src/config-loader');
vi.mock('../src/autoupdater');

beforeEach(() => {
  vi.resetAllMocks();
});

test('invalid event name', async () => {
  const router = new Router(config, {} as WebhookEvent);
  expect(AutoUpdater).toHaveBeenCalledTimes(1);

  const eventName = 'not-a-real-event';
  await expect(router.route(eventName)).rejects.toThrow(
    `Unknown event type '${eventName}', only 'push', 'pull_request', 'workflow_run', and 'schedule' are supported.`,
  );

  const autoUpdateInstance = vi.mocked(AutoUpdater).mock.instances[0];
  expect(autoUpdateInstance.handlePush).toHaveBeenCalledTimes(0);
  expect(autoUpdateInstance.handlePullRequest).toHaveBeenCalledTimes(0);
});

test('reports no conflicts before handling the event', async () => {
  const setOutputSpy = vi.spyOn(core, 'setOutput').mockImplementation(() => {});
  const router = new Router(config, {} as WebhookEvent);

  await router.route('push');

  const { handlePush } = vi.mocked(AutoUpdater).mock.instances[0];
  expect(setOutputSpy.mock.calls).toEqual([[Output.Conflicted, false]]);
  expect(setOutputSpy).toHaveBeenCalledBefore(vi.mocked(handlePush));
});

test('"push" events', async () => {
  const router = new Router(config, {} as WebhookEvent);
  expect(AutoUpdater).toHaveBeenCalledTimes(1);

  await router.route('push');

  const autoUpdateInstance = vi.mocked(AutoUpdater).mock.instances[0];
  expect(autoUpdateInstance.handlePush).toHaveBeenCalledTimes(1);
});

test('"pull_request" events', async () => {
  const router = new Router(config, {} as WebhookEvent);
  expect(AutoUpdater).toHaveBeenCalledTimes(1);

  await router.route('pull_request');

  const autoUpdateInstance = vi.mocked(AutoUpdater).mock.instances[0];
  expect(autoUpdateInstance.handlePullRequest).toHaveBeenCalledTimes(1);
});

test('"workflow_run" events', async () => {
  const router = new Router(config, {} as WebhookEvent);
  expect(AutoUpdater).toHaveBeenCalledTimes(1);

  await router.route('workflow_run');

  const autoUpdateInstance = vi.mocked(AutoUpdater).mock.instances[0];
  expect(autoUpdateInstance.handleWorkflowRun).toHaveBeenCalledTimes(1);
});

test('"workflow_dispatch" events', async () => {
  const router = new Router(config, {} as WebhookEvent);
  expect(AutoUpdater).toHaveBeenCalledTimes(1);

  await router.route('workflow_dispatch');

  const autoUpdateInstance = vi.mocked(AutoUpdater).mock.instances[0];
  expect(autoUpdateInstance.handleWorkflowDispatch).toHaveBeenCalledTimes(1);
});

test('"schedule" events', async () => {
  const router = new Router(config, {} as WebhookEvent);
  expect(AutoUpdater).toHaveBeenCalledTimes(1);

  await router.route('schedule');

  const autoUpdateInstance = vi.mocked(AutoUpdater).mock.instances[0];
  expect(autoUpdateInstance.handleSchedule).toHaveBeenCalledTimes(1);
});
