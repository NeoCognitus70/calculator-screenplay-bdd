# Screenplay Flow Through The System Under Test

This document explains how the Screenplay Pattern flows through a test when it
is used to exercise an application, also known as the System Under Test (SUT).

The examples refer to this calculator project, but the flow applies to most
Screenplay-based automation projects.

## The Big Idea

Screenplay tests describe behaviour from the point of view of an actor.

Instead of asking:

```text
Which test script clicks which selector and asserts which element?
```

Screenplay asks:

```text
Who is trying to achieve something, what ability do they use, what task do they
perform, and what question do they ask about the outcome?
```

That shift matters because it keeps the test close to the language of the
business while still allowing precise technical implementation underneath.

## Flow At A Glance

```mermaid
flowchart LR
  Feature["Gherkin feature"] --> Fixture["Profile-specific BDD fixture"]
  Fixture --> Gateway["screenplayProviderGateway"]
  Gateway --> Step["Step definition"]
  Step --> Actor["Actor"]
  Actor --> Ability["Ability"]
  Actor --> Task["Task"]
  Task --> Interaction["Interaction"]
  Interaction --> Sut["System Under Test"]
  Sut --> Question["Question"]
  Question --> Ensure["ensure + Expectation"]
  Ensure --> Result["Pass or fail"]
```

In this project:

- The SUT is the calculator REST API and browser UI.
- The actor is named in the Gherkin scenario, such as `Ada`.
- The fixtures (`calculatorRestScenario` and `calculatorBrowserScenario` in
  `tests/calculatorFixtures.ts`) delegate to `tests/screenplay/screenplayProviderGateway.ts`,
  which statically selects the `hand-baked-screenplay-pattern` v0.3.0 adapter.
- The abilities are Calculator's HTTP request ability (`requestAbilityProvider(...)`)
  for API use, `BrowseTheWeb` for browser use, and `memoryAbilityProvider()` for
  isolated scenario memory.
- The tasks are calculator goals, such as `Calculate.usingTheApi(...)` and
  `Calculate.usingTheBrowser(...)`.
- The interactions perform mechanics, such as `send(...)` for HTTP calls or
  filling form fields and clicking Calculate in the browser.
- The questions read outcomes, such as `TheApiCalculation.result()`,
  `TheDisplayedCalculation.message()`, and `TheRememberedCalculation`.
- `ensure(question, expectation)` checks a question against `equals(...)` or `includes(...)`.

## Step 1: A Scenario Describes Intent

A BDD scenario starts with examples that describe observable behaviour:

```gherkin
Scenario: Multiply two numbers in the browser
  When Ada calculates 8 times 6 using the browser interface
  Then the displayed result should be "8 * 6 = 48"
```

The scenario does not mention selectors, HTTP clients, response parsing, or
Playwright fixtures. That is intentional. Gherkin should express behaviour the
team can discuss, not automation mechanics.

## Step 2: Profile-Specific Fixtures and Step Definitions Translate Language Into Screenplay

`tests/calculatorFixtures.ts` exposes two profile-specific Playwright fixtures so
REST scenarios never launch a browser or allocate a `page`:

- `calculatorRestScenario` depends strictly on Playwright's `{ request }` fixture
  and calls `createCalculatorRestScenario({ description, apiClient: new PlaywrightApiClient(request) })`.
- `calculatorBrowserScenario` depends strictly on Playwright's `{ page }` fixture
  and calls `createCalculatorBrowserScenario({ description, page })`.

Inside `tests/calculatorSteps.ts`, each `When` step requests the scenario-scoped
actor for its profile from the matching fixture:

```ts
// REST step:
const actor = calculatorRestScenario.actor(actorName, 'rest');

// Browser step:
const actor = calculatorBrowserScenario.actor(actorName, 'browser');
```

In `tests/screenplay/screenplayProviderGateway.ts`, the REST scenario binds:

```text
requestAbilityProvider(apiClient)
memoryAbilityProvider()
```

The browser scenario binds:

```text
provideCalculatorAbility(BrowseTheWeb.token, () => BrowseTheWeb.using(page))
memoryAbilityProvider()
```

Each scenario wrapper also guards against profile mixing (requesting `'browser'`
on a REST scenario or `'rest'` on a browser scenario throws immediately).

The step definition stays thin. Its responsibility is translation:

```text
Gherkin phrase -> typed request -> actor performs task
```

It should not become a procedural test script.

## Step 3: The Actor Performs A Task

A task represents business intent:

```ts
Calculate.usingTheBrowser({
  leftOperand: 8,
  operator: 'multiply',
  rightOperand: 6,
});
```

The task hides the implementation sequence:

```text
remember('lastCalculationRequest', request)
OpenTheCalculator()
EnterTheCalculation(request)
SubmitTheCalculation()
```

That gives the test a useful abstraction boundary. If the UI changes, the task
name can remain stable while the lower-level interactions change.

## Step 4: Interactions Operate The SUT

Interactions are the first layer that knows technical mechanics.

For the browser UI, interactions use Playwright locators through `BrowseTheWeb.token`:

```text
OpenTheCalculator()
EnterTheCalculation(request)
SubmitTheCalculation()
```

For the REST API, tasks use Calculator's provider-neutral HTTP interaction from
`tests/screenplay/calculatorScreenplay.ts`:

```ts
send({ method: 'POST', url: '/api/calculations', body: request })
```

This keeps mechanics isolated. A task says what the actor is trying to do; an
interaction says how the actor physically does it.

## Step 5: The SUT Responds

The SUT may respond through different interfaces:

- REST response body and status code.
- Browser DOM text and settled `data-state` attribute (`idle`, `pending`, `success`, `error`).
- Future examples could include files, database records, queues, or emails.

Screenplay does not require the assertion layer to know where that response came
from. It uses questions to read state through the actor's abilities.

## Step 6: Questions Read Outcomes

Questions describe what the actor wants to know:

```text
TheApiCalculation.result()
TheApiCalculation.errorDetails()
TheDisplayedCalculation.message()
TheRememberedCalculation.result()
TheRememberedCalculation.expression()
```

The important point is that questions are named from the perspective of the
test's intent. They are not named after implementation details such as
`GetTextFromResultOutput`.

This keeps assertions readable:

```ts
ensure(TheDisplayedCalculation.message(), equals('8 * 6 = 48'))
```

## Step 7: Expectations Decide Pass Or Fail

`ensure(...)` resolves the question and compares it with an expectation from
`tests/screenplay/calculatorScreenplay.ts`:

```text
equals(48)
includes('Division by zero is undefined.')
```

If the expectation is not met, `ensure(...)` throws `CalculatorAssertionError`,
the Playwright test fails, and `calculatorFixtures.ts` passes the failure (with
its original stack trace preserved) into `scenario.finish(...)`.

## The Same Flow Works For API And UI

The API scenario follows this shape (without allocating Chromium):

```mermaid
sequenceDiagram
  participant Scenario as Gherkin Scenario
  participant Fixture as calculatorRestScenario
  participant Step as Step Definition
  participant Actor as Actor
  participant Requests as Calculator Request Ability
  participant Sut as Calculator REST API
  participant Question as API Question

  Scenario->>Fixture: allocate REST scenario ({ request })
  Scenario->>Step: Ada calculates 7 plus 5 using the REST API
  Step->>Fixture: actor("Ada", "rest")
  Step->>Actor: attemptsTo(Calculate.usingTheApi(...))
  Actor->>Requests: send POST /api/calculations
  Requests->>Sut: HTTP request
  Sut-->>Requests: HTTP response
  Step->>Actor: attemptsTo(ensure(TheApiCalculation.result(), equals(12)))
  Actor->>Question: answer result question
  Question-->>Actor: 12
```

The UI scenario follows the same Screenplay grammar over Playwright's browser `page`:

```mermaid
sequenceDiagram
  participant Scenario as Gherkin Scenario
  participant Fixture as calculatorBrowserScenario
  participant Step as Step Definition
  participant Actor as Actor
  participant Browser as BrowseTheWeb Ability
  participant Sut as Calculator Browser UI
  participant Question as UI Question

  Scenario->>Fixture: allocate browser scenario ({ page })
  Scenario->>Step: Ada calculates 8 times 6 using the browser interface
  Step->>Fixture: actor("Ada", "browser")
  Step->>Actor: attemptsTo(Calculate.usingTheBrowser(...))
  Actor->>Browser: open page, fill fields, submit
  Browser->>Sut: user-like browser actions
  Sut-->>Browser: settled data-state and rendered result
  Step->>Actor: attemptsTo(ensure(TheDisplayedCalculation.message(), equals(...)))
  Actor->>Question: answer displayed message question
  Question-->>Actor: 8 * 6 = 48
```

The interface changes, but the Screenplay grammar stays consistent.

## Why This Helps Test Design

Screenplay supports SOLID test automation:

- Single responsibility: abilities, interactions, tasks, and questions each have one role.
- Open/closed: add new tasks or questions without rewriting every scenario.
- Dependency inversion: domain tasks, questions, and steps depend on Calculator's
  structural seam (`tests/screenplay/calculatorScreenplay.ts`), not on concrete
  provider classes or raw Playwright calls everywhere.

It also supports a healthy test pyramid:

- Unit and contract-script tests prove calculator rules, port parsing, and guard scripts directly.
- API and controller tests prove the REST boundary, HTTP lifecycle edges, and UI state machine.
- BDD Screenplay tests prove business-readable examples through API and UI workflows.

The result is a test suite that teaches both application behaviour and automation
architecture.

## Common Smells

Watch for these as a Screenplay project grows:

- Step definitions full of selectors or HTTP response parsing.
- Tasks named after implementation mechanics instead of user intent.
- Questions named after DOM structure instead of observable outcomes.
- Actors or BDD fixtures pulling in unused browser resources for pure API tests.
- BDD scenarios duplicating every unit or API test case through the browser.

When those appear, move mechanics downward into interactions or abilities, move
intent upward into tasks, split fixtures by profile, and keep Gherkin focused on
examples worth discussing.
