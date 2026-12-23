/** Profile-specific scenario-scoped Calculator provider/Actor fixtures for BDD tests. */
import type { TestInfo } from '@playwright/test';
import { test as bddTest } from 'playwright-bdd';
import { PlaywrightApiClient } from './screenplayApiClient.js';
import type {
  CalculatorScenario,
  CalculatorSceneOutcome,
} from './screenplay/calculatorScreenplay.js';
import {
  createCalculatorBrowserScenario,
  createCalculatorRestScenario,
} from './screenplay/screenplayProviderGateway.js';

export interface CalculatorFixtures {
  readonly calculatorRestScenario: CalculatorScenario;
  readonly calculatorBrowserScenario: CalculatorScenario;
}

export const test = bddTest.extend<CalculatorFixtures>({
  calculatorRestScenario: async ({ request }, use, testInfo) => {
    const scenario = createCalculatorRestScenario({
      description: testInfo.titlePath.join(' › '),
      apiClient: new PlaywrightApiClient(request),
    });

    try {
      await use(scenario);
    } finally {
      scenario.finish(outcomeFrom(testInfo));
    }
  },
  calculatorBrowserScenario: async ({ page }, use, testInfo) => {
    const scenario = createCalculatorBrowserScenario({
      description: testInfo.titlePath.join(' › '),
      page,
    });

    try {
      await use(scenario);
    } finally {
      scenario.finish(outcomeFrom(testInfo));
    }
  },
});

export function outcomeFrom(
  testInfo: Pick<TestInfo, 'status' | 'error'>,
): CalculatorSceneOutcome {
  if (testInfo.status === 'passed') return { status: 'success' };

  const error = new Error(
    testInfo.error?.message ??
      `Calculator scenario finished with status ${testInfo.status ?? 'unknown'}.`,
  );
  if (testInfo.error?.stack) {
    error.stack = testInfo.error.stack;
  }

  return {
    status: 'failure',
    error,
  };
}
