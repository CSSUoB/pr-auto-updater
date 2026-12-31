# Automatic PR Updater

[![Tests](https://github.com/CSSUoB/pr-auto-updater/actions/workflows/tests.yml/badge.svg)](https://github.com/CSSUoB/pr-auto-updater/actions/workflows/tests.yml) [![codecov](https://codecov.io/gh/CSSUoB/pr-auto-updater/graph/badge.svg?token=KDQTQH6PBC)](https://codecov.io/gh/CSSUoB/pr-auto-updater)

A GitHub Action that keeps pull request branches up to date. When changes land on a branch, it merges them into the open pull requests that target that branch, or rebases those pull requests on top.

![A pull request with merge commits added by the action](/docs/images/autoupdate-example.png)

## Usage

Create `.github/workflows/pr-auto-update.yml` in your repository:

<!-- x-release-please-start-version -->

```yaml
name: pr-auto-update
on:
  push:
    # List every branch that your pull requests target.
    branches:
      - main

permissions:
  contents: write
  pull-requests: write

jobs:
  pr-auto-update:
    runs-on: ubuntu-latest
    steps:
      - uses: CSSUoB/pr-auto-updater@v7.0.1
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

<!-- x-release-please-end -->

Check the [releases page](https://github.com/CSSUoB/pr-auto-updater/releases) for the latest version. The action runs in Docker, so it needs a Linux runner.

To get new versions without editing your workflow, use the `v7` tag instead. It moves to each new release until the next breaking change. <!-- x-release-please-major -->

### Running your checks after an update

When the action uses the default `GITHUB_TOKEN`, its updates don't start your `push` workflows, and your `pull_request` workflows wait for someone to approve them. This is [a GitHub restriction](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow).

To run them automatically, use a GitHub App token instead:

1. [Register a GitHub App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app) with read and write access to **Contents** and **Pull requests**, then install it on your repository.
2. Save the app's client ID as a repository variable and its private key as a repository secret.
3. Create a token in the workflow and pass it to the action:

<!-- x-release-please-start-version -->

```yaml
name: pr-auto-update
on:
  push:
    branches:
      - main

# The app token has its own permissions.
permissions: {}

jobs:
  pr-auto-update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/create-github-app-token@v3
        id: app-token
        with:
          client-id: ${{ vars.PR_AUTO_UPDATE_CLIENT_ID }}
          private-key: ${{ secrets.PR_AUTO_UPDATE_PRIVATE_KEY }}

      - uses: CSSUoB/pr-auto-updater@v7.0.1
        env:
          GITHUB_TOKEN: ${{ steps.app-token.outputs.token }}
```

<!-- x-release-please-end -->

### Supported events

| Event               | Pull requests updated                                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `push`              | Those targeting the branch that was pushed to                                                                          |
| `pull_request`      | The one that triggered the event                                                                                       |
| `workflow_run`      | Those targeting the branch the other workflow ran on, if that workflow was started by a `push` or `pull_request` event |
| `workflow_dispatch` | Those targeting the branch chosen for the run                                                                          |
| `schedule`          | Those targeting the repository's default branch                                                                        |

## Configuration

Set these as `env` values on the action's step. Only `GITHUB_TOKEN` is required.

### Which pull requests to update

- `PR_FILTER`: which pull requests to consider.
  - `all` (default): every pull request.
  - `labelled`: those with at least one of the labels in `PR_LABELS`.
  - `protected`: those targeting a [protected branch](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).
  - `auto_merge`: those with [auto-merge](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/automatically-merging-a-pull-request) turned on.
- `PR_LABELS`: a comma-separated list of labels, used when `PR_FILTER` is `labelled`. If it is empty, nothing is updated.
- `EXCLUDED_LABELS`: a comma-separated list of labels. Pull requests with any of these are skipped, whatever `PR_FILTER` is set to.
- `PR_READY_STATE`: whether to include drafts.
  - `all` (default): drafts and pull requests that are ready for review.
  - `ready_for_review`: skip drafts.
  - `draft`: only drafts.

### How to update them

- `UPDATE_METHOD`: how to bring in the changes.
  - `merge` (default): add a merge commit.
  - `rebase`: rebase the pull request's branch. This rewrites its commits, so anyone with a local copy will need to reset it.
- `MERGE_MSG`: a custom message for the merge commit. Not used when rebasing.
- `RETRY_COUNT`: how many times to retry a failed update (default: `5`). Merge conflicts are not retried.
- `RETRY_SLEEP`: how long to wait between retries, in milliseconds (default: `300`).
- `DRY_RUN`: set to `true` to log what would be updated without changing anything (default: `false`).

### What to do about merge conflicts

- `MERGE_CONFLICT_ACTION`: what to do when a pull request can't be updated because of a conflict. The remaining pull requests are still updated.
  - `fail` (default): mark the run as failed.
  - `ignore`: skip the pull request.
  - `label`: label the pull request and comment on it.
- `MERGE_CONFLICT_LABEL`: the label that `label` adds (default: `merge-conflict`).

With `label`, the action tries the pull request again each time it runs, and comments only when it adds the label. Once the pull request has been updated, or is already up to date, the action removes the label.

To stop updates after a conflict instead, add the conflict label to `EXCLUDED_LABELS`. You will then need to remove the label yourself after fixing the conflict.

### Example

This updates pull requests labelled `sync`, unless they are drafts or labelled `on-hold`, and labels any that have conflicts:

<!-- x-release-please-start-version -->

```yaml
- uses: CSSUoB/pr-auto-updater@v7.0.1
  env:
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
    PR_FILTER: labelled
    PR_LABELS: sync
    EXCLUDED_LABELS: on-hold
    PR_READY_STATE: ready_for_review
    MERGE_CONFLICT_ACTION: label
    MERGE_CONFLICT_LABEL: conflict
```

<!-- x-release-please-end -->

## Outputs

| Name         | Description                                                      |
| ------------ | ---------------------------------------------------------------- |
| `conflicted` | `true` if any pull request had a merge conflict, or else `false` |

To use it in a later step, set `MERGE_CONFLICT_ACTION` to `ignore` or `label`, because `fail` stops the job:

<!-- x-release-please-start-version -->

```yaml
- uses: CSSUoB/pr-auto-updater@v7.0.1
  id: pr-auto-update
  env:
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
    MERGE_CONFLICT_ACTION: ignore

- run: echo 'Merge conflicts found'
  if: steps.pr-auto-update.outputs.conflicted == 'true'
```

<!-- x-release-please-end -->

## Limitations

Pull requests from forks are skipped.

## Credits

Based on [chinthakagodawita/autoupdate](https://github.com/chinthakagodawita/autoupdate). To merge pull requests automatically as well, see [automerge](https://github.com/pascalgn/automerge-action).
