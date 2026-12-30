import * as ghCore from '@actions/core';
import type { ConfigLoader } from '../config-loader';
import type { GitHubService } from '../services/GitHubService';
import type { PullRequest } from '../types';
import { errorMessage } from './errorMessage';
import { isRequestError } from './isRequestError';
import { isSameLabel } from './isSameLabel';

/**
 * Remove the conflict label. Only call this once the pull request is known to
 * have no conflict, not when it was merely skipped.
 */
export async function clearConflictLabel(
  config: ConfigLoader,
  github: GitHubService,
  pull: PullRequest,
): Promise<void> {
  if (config.mergeConflictAction() !== 'label' || config.dryRun()) return;

  const label = config.mergeConflictLabel();
  if (!pull.labels.some((l) => isSameLabel(l.name, label))) return;

  try {
    await github.removeIssueLabel(
      pull.base.repo.owner.login,
      pull.base.repo.name,
      pull.number,
      label,
    );
    ghCore.info(`No longer conflicted, removed label '${label}'.`);
  } catch (e: unknown) {
    // Someone else has already removed the label.
    if (e instanceof Error && isRequestError(e) && e.status === 404) return;

    // Fail the run, but don't throw, as the update itself was fine.
    ghCore.setFailed(
      `Caught error trying to remove label '${label}': ${errorMessage(e)}`,
    );
  }
}
