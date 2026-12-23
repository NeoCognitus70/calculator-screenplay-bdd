/**
 * Responsibility: verify the browser UI controller's resilience to a failed
 * `/api/calculations` request.
 *
 * Pedagogical decision: this sits alongside the other unit-and-api tests
 * (bottom of the pyramid) rather than inside a Gherkin scenario, because it
 * proves an engineering property of the controller (the `data-state`
 * contract is total) rather than a user-facing business rule.
 */
import { expect, test } from '@playwright/test';

test.describe('Calculator UI controller error handling', () => {
  test('settles to a visible error state when the calculations request fails', async ({
    page,
  }) => {
    // CAL-11: before the fix, an aborted/failed fetch left an unhandled
    // rejection and #calculation-result stuck at data-state="idle".
    await page.route('**/api/calculations', (route) => route.abort());

    await page.goto('/');
    await page.getByLabel('Left operand').fill('8');
    await page.getByLabel('Operator').selectOption('multiply');
    await page.getByLabel('Right operand').fill('6');
    await page.getByRole('button', { name: 'Calculate' }).click();

    const result = page.locator('#calculation-result');
    await expect(result).toHaveAttribute('data-state', 'error');
    await expect(result).toHaveText('The calculator service could not be reached.');
  });
});

test.describe('Calculator UI controller input validation (CAL-17)', () => {
  // The form is `novalidate`, so the controller — not the browser's native
  // validation bubble — owns the accessible feedback. A blank/whitespace operand
  // is *missing input* and must settle to an error, never silently calculate as
  // zero (`Number('')` is 0). Numeric zero and decimals are valid and reach the
  // API. (A non-numeric string like 'abc' is unreachable through the
  // `type="number"` inputs; the non-finite path is defended by `readNumber`'s
  // `Number.isFinite` guard and, in depth, by the server's 400 contract test.)
  const missingInputMessage = 'Enter finite numbers for both operands.';

  const cases = [
    { name: 'a blank left operand', left: '', operator: 'multiply', right: '6', state: 'error' },
    { name: 'a blank right operand', left: '8', operator: 'multiply', right: '', state: 'error' },
    { name: 'numeric zero operands', left: '0', operator: 'add', right: '0', state: 'success', text: '0 + 0 = 0' },
    { name: 'decimal operands', left: '2.5', operator: 'multiply', right: '4', state: 'success', text: '2.5 * 4 = 10' },
  ] as const;

  for (const testCase of cases) {
    test(`settles ${testCase.name} to a visible ${testCase.state} state`, async ({ page }) => {
      await page.goto('/');
      await page.getByLabel('Left operand').fill(testCase.left);
      await page.getByLabel('Operator').selectOption(testCase.operator);
      await page.getByLabel('Right operand').fill(testCase.right);
      await page.getByRole('button', { name: 'Calculate' }).click();

      const result = page.locator('#calculation-result');
      await expect(result).toHaveAttribute('data-state', testCase.state);
      await expect(result).toHaveText(
        testCase.state === 'error' ? missingInputMessage : testCase.text,
      );
    });
  }
});

test.describe('Calculator UI controller state machine and concurrency (CAL-26)', () => {
  test('starts in idle state and resets cleanly without aria-busy', async ({ page }) => {
    await page.goto('/');

    const result = page.locator('#calculation-result');
    await expect(result).toHaveAttribute('data-state', 'idle');
    await expect(result).not.toHaveAttribute('aria-busy', 'true');

    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(result).toHaveAttribute('data-state', 'success');
    await expect(result).toHaveText('7 + 5 = 12');
    await expect(result).not.toHaveAttribute('aria-busy', 'true');

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(result).toHaveAttribute('data-state', 'idle');
    await expect(result).toHaveText('Enter values and calculate.');
    await expect(result).not.toHaveAttribute('aria-busy', 'true');
  });

  test('transitions to pending with aria-busy while a second calculation is in flight', async ({
    page,
  }) => {
    await page.goto('/');
    const result = page.locator('#calculation-result');

    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(result).toHaveAttribute('data-state', 'success');
    await expect(result).toHaveText('7 + 5 = 12');

    let releaseSecondResponse: (() => void) | undefined;
    const secondRequestReachedServer = new Promise<void>((resolve) => {
      void page.route('**/api/calculations', async (route) => {
        resolve();
        await new Promise<void>((release) => {
          releaseSecondResponse = release;
        });
        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify({ result: 48, expression: '8 * 6 = 48' }),
        });
      });
    });

    await page.getByLabel('Left operand').fill('8');
    await page.getByLabel('Operator').selectOption('multiply');
    await page.getByLabel('Right operand').fill('6');
    await page.getByRole('button', { name: 'Calculate' }).click();

    await secondRequestReachedServer;

    await expect(result).toHaveAttribute('data-state', 'pending');
    await expect(result).toHaveAttribute('aria-busy', 'true');
    await expect(
      page.locator('#calculation-result[data-state="success"], #calculation-result[data-state="error"]'),
    ).toHaveCount(0);

    releaseSecondResponse?.();

    await expect(result).toHaveAttribute('data-state', 'success');
    await expect(result).not.toHaveAttribute('aria-busy', 'true');
    await expect(result).toHaveText('8 * 6 = 48');
  });

  test('ignores stale responses from earlier submissions and after reset', async ({ page }) => {
    await page.goto('/');
    const result = page.locator('#calculation-result');

    let releaseFirst: (() => void) | undefined;
    let releaseThird: (() => void) | undefined;
    let requestCount = 0;

    let firstReached: (() => void) | undefined;
    const firstInFlight = new Promise<void>((resolve) => {
      firstReached = resolve;
    });
    let thirdReached: (() => void) | undefined;
    const thirdInFlight = new Promise<void>((resolve) => {
      thirdReached = resolve;
    });

    await page.route('**/api/calculations', async (route) => {
      requestCount += 1;
      if (requestCount === 1) {
        firstReached?.();
        await new Promise<void>((release) => {
          releaseFirst = release;
        });
        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify({ result: 11, expression: '10 + 1 = 11' }),
        });
        return;
      }
      if (requestCount === 2) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify({ result: 22, expression: '20 + 2 = 22' }),
        });
        return;
      }

      thirdReached?.();
      await new Promise<void>((release) => {
        releaseThird = release;
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify({ result: 33, expression: '30 + 3 = 33' }),
      });
    });

    // Submission 1 (held open)
    await page.getByLabel('Left operand').fill('10');
    await page.getByLabel('Operator').selectOption('add');
    await page.getByLabel('Right operand').fill('1');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await firstInFlight;
    await expect(result).toHaveAttribute('data-state', 'pending');

    // Submission 2 (resolves immediately)
    await page.getByLabel('Left operand').fill('20');
    await page.getByLabel('Right operand').fill('2');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(result).toHaveAttribute('data-state', 'success');
    await expect(result).toHaveText('20 + 2 = 22');

    // Now release stale Submission 1; newer Submission 2 must not be overwritten.
    releaseFirst?.();
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 50)));
    await expect(result).toHaveAttribute('data-state', 'success');
    await expect(result).toHaveText('20 + 2 = 22');

    // Submission 3 (held open), then user clicks Reset before it finishes.
    await page.getByLabel('Left operand').fill('30');
    await page.getByLabel('Right operand').fill('3');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await thirdInFlight;
    await expect(result).toHaveAttribute('data-state', 'pending');

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(result).toHaveAttribute('data-state', 'idle');
    await expect(result).not.toHaveAttribute('aria-busy', 'true');

    releaseThird?.();
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 50)));
    await expect(result).toHaveAttribute('data-state', 'idle');
    await expect(result).toHaveText('Enter values and calculate.');
  });
});
