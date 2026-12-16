import { afterEach, describe, expect, test } from 'vitest';

import { ConfigLoader } from '../src/config-loader';

const tests = [
  {
    name: 'githubToken',
    envVar: 'GITHUB_TOKEN',
    required: true,
    default: '',
    type: 'string',
  },
  {
    name: 'dryRun',
    envVar: 'DRY_RUN',
    required: false,
    default: false,
    type: 'bool',
  },
  {
    name: 'pullRequestLabels',
    envVar: 'PR_LABELS',
    required: false,
    default: [],
    type: 'list',
  },
  {
    name: 'excludedLabels',
    envVar: 'EXCLUDED_LABELS',
    required: false,
    default: [],
    type: 'list',
  },
  {
    name: 'mergeMsg',
    envVar: 'MERGE_MSG',
    required: false,
    default: '',
    type: 'string',
  },
  {
    name: 'conflictMsg',
    envVar: 'CONFLICT_MSG',
    required: false,
    default: '',
    type: 'string',
  },
  {
    name: 'retryCount',
    envVar: 'RETRY_COUNT',
    required: false,
    default: 5,
    type: 'int',
  },
  {
    name: 'retrySleep',
    envVar: 'RETRY_SLEEP',
    required: false,
    default: 300,
    type: 'int',
  },
  {
    name: 'mergeConflictAction',
    envVar: 'MERGE_CONFLICT_ACTION',
    required: false,
    default: 'fail',
    type: 'string',
  },
  {
    name: 'mergeConflictLabel',
    envVar: 'MERGE_CONFLICT_LABEL',
    required: false,
    default: 'merge-conflict',
    type: 'string',
  },
  {
    name: 'githubRef',
    envVar: 'GITHUB_REF',
    required: true,
    default: '',
    type: 'string',
  },
  {
    name: 'githubRepository',
    envVar: 'GITHUB_REPOSITORY',
    required: true,
    default: '',
    type: 'string',
  },
];

for (const testDef of tests) {
  test(`test that '${testDef.name}' returns the correct environment value`, () => {
    // All environment variables are technically strings.
    let dummyValue: string;
    let expectedValue: string | number | boolean | string[];
    switch (testDef.type) {
      case 'string':
        dummyValue = 'some-dummy-value';
        expectedValue = dummyValue;
        break;

      case 'int':
        dummyValue = '42';
        expectedValue = 42;
        break;

      case 'bool':
        dummyValue = 'true';
        expectedValue = true;
        break;

      case 'list':
        dummyValue = ' one,two ,three';
        expectedValue = ['one', 'two', 'three'];
        break;

      default:
        throw new Error(
          `Unknown config test '${testDef.type}' for function '${testDef.name}'`,
        );
    }

    process.env[testDef.envVar] = dummyValue;
    const config = new ConfigLoader();
    // Ignore noImplicitAny so we can invoke the function by string index.
    // @ts-ignore
    const value = config[testDef.name]();
    expect(value).toEqual(expectedValue);

    // Restore environment.
    delete process.env[testDef.envVar];
  });

  if (testDef.required) {
    test(`test that '${testDef.name}' throws an error if an env var is not defined`, () => {
      const config = new ConfigLoader();
      expect(() => {
        // Ignore noImplicitAny so we can invoke the function by string index.
        // @ts-ignore
        config[testDef.name]();
      }).toThrow(
        `Environment variable '${testDef.envVar}' was not provided, please define it and try again.`,
      );
    });
  } else {
    test(`test that '${testDef.name}' returns its default value if an env var is not defined`, () => {
      const config = new ConfigLoader();
      // Ignore noImplicitAny so we can invoke the function by string index.
      // @ts-ignore
      const value = config[testDef.name]();
      expect(value).toEqual(testDef.default);
    });
  }
}

describe('pullRequestFilter', () => {
  afterEach(() => {
    delete process.env.PR_FILTER;
  });

  test("defaults to 'all' when PR_FILTER is not defined", () => {
    expect(new ConfigLoader().pullRequestFilter()).toEqual('all');
  });

  test.each([
    ['all', 'all'],
    ['protected', 'protected'],
    ['labelled', 'labelled'],
    ['auto_merge', 'auto_merge'],
    [' Labelled ', 'labelled'],
    ['', 'all'],
  ])("reads '%s' as '%s'", (input, expected) => {
    process.env.PR_FILTER = input;
    expect(new ConfigLoader().pullRequestFilter()).toEqual(expected);
  });

  // An unrecognised value previously matched no filter, so every pull request
  // was updated.
  test.each(['labeled', 'automerge'])(
    "throws on the unsupported value '%s'",
    (filter) => {
      process.env.PR_FILTER = filter;
      expect(() => new ConfigLoader().pullRequestFilter()).toThrow(
        `Invalid PR_FILTER value '${filter}', must be one of 'all', 'protected', 'labelled', 'auto_merge'.`,
      );
    },
  );
});

describe('pullRequestReadyState', () => {
  afterEach(() => {
    delete process.env.PR_READY_STATE;
  });

  test("defaults to 'all' when PR_READY_STATE is not defined", () => {
    expect(new ConfigLoader().pullRequestReadyState()).toEqual('all');
  });

  test.each([
    ['all', 'all'],
    ['ready_for_review', 'ready_for_review'],
    ['draft', 'draft'],
    [' Draft ', 'draft'],
    ['', 'all'],
  ])("reads '%s' as '%s'", (input, expected) => {
    process.env.PR_READY_STATE = input;
    expect(new ConfigLoader().pullRequestReadyState()).toEqual(expected);
  });

  // An unrecognised value previously matched no state, so drafts and ready pull
  // requests were both updated.
  test.each(['ready', 'drafts'])(
    "throws on the unsupported value '%s'",
    (state) => {
      process.env.PR_READY_STATE = state;
      expect(() => new ConfigLoader().pullRequestReadyState()).toThrow(
        `Invalid PR_READY_STATE value '${state}', must be one of 'all', 'ready_for_review', 'draft'.`,
      );
    },
  );
});

describe('updateMethod', () => {
  afterEach(() => {
    delete process.env.UPDATE_METHOD;
  });

  test("defaults to 'merge' when UPDATE_METHOD is not defined", () => {
    expect(new ConfigLoader().updateMethod()).toEqual('merge');
  });

  test.each(['merge', 'rebase'])("accepts '%s'", (method) => {
    process.env.UPDATE_METHOD = method;
    expect(new ConfigLoader().updateMethod()).toEqual(method);
  });

  test.each([
    ['REBASE', 'rebase'],
    ['Rebase', 'rebase'],
    ['  rebase  ', 'rebase'],
  ])("normalises '%s' to '%s'", (input, expected) => {
    process.env.UPDATE_METHOD = input;
    expect(new ConfigLoader().updateMethod()).toEqual(expected);
  });

  // An unrecognised value previously fell through to a silent merge, which
  // meant a typo performed the opposite of what was asked for.
  test.each(['rebse', 'squash', ''])(
    "throws on the unsupported value '%s'",
    (method) => {
      process.env.UPDATE_METHOD = method;
      expect(() => new ConfigLoader().updateMethod()).toThrow(
        `Invalid UPDATE_METHOD value '${method}', must be one of 'merge' or 'rebase'.`,
      );
    },
  );
});
