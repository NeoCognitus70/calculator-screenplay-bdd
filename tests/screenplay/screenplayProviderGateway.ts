/**
 * Calculator's single composition gateway.
 *
 * Provider selection is deliberately static. This module owns scenario
 * creation and profile-specific REST/browser ability bindings; callers request
 * only a scenario-scoped Actor for the required profile, so REST BDD scenarios
 * never allocate a browser `page` fixture.
 */
import type { Page } from '@playwright/test';
import { BrowseTheWeb } from '../screenplayBrowseTheWeb.js';
import {
  memoryAbilityProvider,
  provideCalculatorAbility,
  requestAbilityProvider,
  type CalculatorActor,
  type CalculatorExecutionExtension,
  type CalculatorHttpClient,
  type CalculatorLifecycleEvent,
  type CalculatorProviderProfile,
  type CalculatorScenario,
  type CalculatorSceneOutcome,
  type CalculatorScreenplayProvider,
} from './calculatorScreenplay.js';
import { HandBakedScreenplayProvider } from './handBakedScreenplayProvider.js';

const selectedProvider: CalculatorScreenplayProvider = new HandBakedScreenplayProvider();

export const calculatorProviderName = selectedProvider.name;

export interface CalculatorRestScenarioDependencies {
  readonly description: string;
  readonly apiClient: CalculatorHttpClient;
}

export interface CalculatorBrowserScenarioDependencies {
  readonly description: string;
  readonly page: Page;
}

export function createCalculatorRestScenario(
  dependencies: CalculatorRestScenarioDependencies,
): CalculatorScenario {
  const scenario = selectedProvider.createScenario(dependencies.description, {
    rest: [requestAbilityProvider(dependencies.apiClient), memoryAbilityProvider()],
    browser: [],
  });

  return guardScenarioProfile(scenario, 'rest', dependencies.description);
}

export function createCalculatorBrowserScenario(
  dependencies: CalculatorBrowserScenarioDependencies,
): CalculatorScenario {
  const scenario = selectedProvider.createScenario(dependencies.description, {
    rest: [],
    browser: [
      provideCalculatorAbility(BrowseTheWeb.token, () => BrowseTheWeb.using(dependencies.page)),
      memoryAbilityProvider(),
    ],
  });

  return guardScenarioProfile(scenario, 'browser', dependencies.description);
}

function guardScenarioProfile(
  scenario: CalculatorScenario,
  allowedProfile: CalculatorProviderProfile,
  description: string,
): CalculatorScenario {
  return {
    get providerName(): string {
      return scenario.providerName;
    },
    actor(name: string, profile: CalculatorProviderProfile): CalculatorActor {
      if (profile !== allowedProfile) {
        throw new Error(
          `Calculator scenario '${description}' only allows the ${allowedProfile} profile; ` +
            `cannot request a ${profile} actor.`,
        );
      }
      return scenario.actor(name, profile);
    },
    start(extension?: CalculatorExecutionExtension): void {
      scenario.start(extension);
    },
    finish(
      outcome: CalculatorSceneOutcome,
      extension?: CalculatorExecutionExtension,
    ): void {
      scenario.finish(outcome, extension);
    },
    events(): readonly CalculatorLifecycleEvent[] {
      return scenario.events();
    },
  };
}
