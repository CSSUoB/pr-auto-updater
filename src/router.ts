import * as ghCore from '@actions/core';
import type { WebhookEvent } from '@octokit/webhooks-types';
import { AutoUpdater } from '../src/autoupdater';
import { ConfigLoader } from '../src/config-loader';
import { Output } from '../src/Output';

export class Router {
  updater: AutoUpdater;

  constructor(config: ConfigLoader, eventData: WebhookEvent) {
    this.updater = new AutoUpdater(config, eventData);
  }

  /**
   * Route a Github event to a handler.
   *
   * @param eventName
   * @returns {Promise<void>}
   */
  async route(eventName: string | undefined): Promise<void> {
    // The output covers the whole run and the last write wins, so it is set to
    // false once here and only ever changed to true, when a conflict is found.
    ghCore.setOutput(Output.Conflicted, false);

    if (eventName === 'pull_request') {
      await this.updater.handlePullRequest();
    } else if (eventName === 'push') {
      await this.updater.handlePush();
    } else if (eventName === 'workflow_run') {
      await this.updater.handleWorkflowRun();
    } else if (eventName === 'workflow_dispatch') {
      await this.updater.handleWorkflowDispatch();
    } else if (eventName === 'schedule') {
      await this.updater.handleSchedule();
    } else {
      throw new Error(
        `Unknown event type '${eventName}', only 'push', 'pull_request', 'workflow_run', and 'schedule' are supported.`,
      );
    }
  }
}
