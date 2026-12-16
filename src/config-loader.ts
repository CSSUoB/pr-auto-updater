export class ConfigLoader {
  env: NodeJS.ProcessEnv;

  constructor() {
    this.env = process.env;
  }

  githubToken(): string {
    return this.getValue('GITHUB_TOKEN', true);
  }

  dryRun(): boolean {
    const val = this.getValue('DRY_RUN', false, 'false');
    return val === 'true';
  }

  pullRequestFilter(): string {
    return this.getChoice('PR_FILTER', [
      'all',
      'protected',
      'labelled',
      'auto_merge',
    ]);
  }

  pullRequestLabels(): Array<string> {
    const rawLabels = this.getValue('PR_LABELS', false, '').toString().trim();
    if (rawLabels === '') {
      return [];
    }
    return rawLabels.split(',').map((label: string) => label.trim());
  }

  excludedLabels(): Array<string> {
    const rawLabels = this.getValue('EXCLUDED_LABELS', false, '')
      .toString()
      .trim();
    if (rawLabels === '') {
      return [];
    }
    return rawLabels.split(',').map((label: string) => label.trim());
  }

  mergeMsg(): string {
    const msg = this.getValue('MERGE_MSG', false, '').toString().trim();
    return msg;
  }

  conflictMsg(): string {
    const msg = this.getValue('CONFLICT_MSG', false, '').toString().trim();
    return msg;
  }

  updateMethod(): string {
    // one of 'merge' or 'rebase'.
    const method = this.getValue('UPDATE_METHOD', false, 'merge')
      .toString()
      .trim()
      .toLowerCase();

    if (method !== 'merge' && method !== 'rebase') {
      throw new Error(
        `Invalid UPDATE_METHOD value '${method}', must be one of 'merge' or 'rebase'.`,
      );
    }

    return method;
  }

  retryCount(): number {
    return parseInt(this.getValue('RETRY_COUNT', false, 5), 10);
  }

  retrySleep(): number {
    // In milliseconds.
    return parseInt(this.getValue('RETRY_SLEEP', false, 300), 10);
  }

  mergeConflictAction(): string {
    // one of 'fail' or 'ignore'.
    return this.getValue('MERGE_CONFLICT_ACTION', false, 'fail');
  }

  mergeConflictLabel(): string {
    return this.getValue('MERGE_CONFLICT_LABEL', false, 'merge-conflict');
  }

  githubRef(): string {
    return this.getValue('GITHUB_REF', true, '');
  }

  githubRepository(): string {
    return this.getValue('GITHUB_REPOSITORY', true, '');
  }

  pullRequestReadyState(): string {
    return this.getChoice('PR_READY_STATE', [
      'all',
      'ready_for_review',
      'draft',
    ]);
  }

  /**
   * Read an optional setting that only accepts certain values. The first choice
   * is the default, and is also used when the setting is blank.
   */
  private getChoice(key: string, choices: string[]): string {
    const value =
      this.getValue(key, false, '').toString().trim().toLowerCase() ||
      choices[0];

    if (!choices.includes(value)) {
      throw new Error(
        `Invalid ${key} value '${value}', must be one of '${choices.join("', '")}'.`,
      );
    }

    return value;
  }

  getValue(key: string, required = false, defaultVal?: any): any {
    if (
      key in this.env &&
      this.env[key] !== null &&
      this.env[key] !== undefined
    ) {
      return this.env[key];
    }

    if (required) {
      throw new Error(
        `Environment variable '${key}' was not provided, please define it and try again.`,
      );
    }

    return defaultVal;
  }
}

export default new ConfigLoader();
