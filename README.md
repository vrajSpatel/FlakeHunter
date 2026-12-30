# FlakeHunter

Finds flaky tests, the ones that pass and fail on the same code, and stops them from blocking your team.

A GitHub Action reruns every failed test. If it passes on a second try, it's flaky. If it keeps failing, it's a real problem. A server remembers the results, puts the worst offenders in quarantine, and shows their history on a dashboard.

![Dashboard](docs/dashboard.png)

## In plain words

Programmers write automatic checks, called tests, that run on every change. Green means fine, red means something broke.

Some tests are like a smoke alarm that beeps at random. Nothing is burning, but someone has to get up and look. After enough false alarms people stop looking, and one day there is a real fire.

FlakeHunter is a neighbour who goes to check each time the alarm beeps. False alarm? It writes that down and lets everyone keep working. Real fire? It calls you. And it keeps a list of the alarms that need a new battery.

## Results

A demo shop with 60 tests, of which I made 10 flaky on purpose, tested 50 times:

| | Without FlakeHunter | With FlakeHunter |
| --- | --- | --- |
| Builds that failed for no good reason | 49 of 50 | 0 of 50 |

| | |
| --- | --- |
| Planted flaky tests found | 9 of 10 |
| Healthy tests wrongly flagged | 0 |
| Price: extra time per build | 8 s for the reruns |

The tenth never failed in those 50 builds, so there was nothing to find. How this was measured is in [METRICS.md](METRICS.md). Why each of the ten tests flaked, and how to fix it, is in **[Ten reasons why tests flake](docs/flaky-root-causes.md)**.

## How it works

```mermaid
flowchart LR
  T["Your tests<br/>write a JUnit report"] --> A["FlakeHunter action<br/>reruns each failure up to 3 times"]
  A -->|"results"| S["Server<br/>Express, PostgreSQL"]
  S -->|"quarantine list"| A
  A --> P["Comment on the<br/>pull request"]
  A --> B{"Any real failure?"}
  B -->|"no"| G["Build passes"]
  B -->|"yes"| R["Build fails"]
  S --> D["Dashboard<br/>React"]
```

- **Score:** the share of a test's last 50 runs in which it was flaky.
- **Into quarantine:** flaky in at least 5% of its last 50 runs, after 5 runs or more. A person can add a test too. The test still runs and is still reported, but it can't fail the build.
- **Out again:** after 20 passes in a row.
- **If the server is down,** nothing is quarantined and every real failure blocks. That is the safe side.

## Add it to a repository

```yaml
- run: npx jest --reporters=default --reporters=jest-junit
  continue-on-error: true
- uses: vrajSpatel/FlakeHunter@main
  with: { report: junit.xml, server-url: "https://your-server", token: "${{ secrets.FLAKEHUNTER_TOKEN }}" }
```

`continue-on-error` lets FlakeHunter decide instead of the test step. Set `addFileAttribute: "true"` for `jest-junit`. For pytest, add `framework: pytest`. For anything else that writes JUnit reports, give your own `rerun-command`. To get comments on pull requests, the job needs `permissions: pull-requests: write`.

## Run it on your computer

Double-click `start.bat`, or follow [HOW_TO_RUN.md](HOW_TO_RUN.md).

```
action/      the GitHub Action: reads reports, reruns, comments
server/      REST API and database (Express, Prisma, PostgreSQL)
dashboard/   React, Recharts, Tailwind
demo/        a small shop with 60 tests, and a fix for each flaky one
scripts/     the experiment behind the numbers
```

Tests: `npm test` runs 27 tests. The server's tests use a real PostgreSQL.

## Limits

- A test that is quarantined and then *really* breaks doesn't block a build either. It is listed in every comment until someone looks.
- A very flaky test can fail all its reruns and look like a real failure.
- pytest support is covered by unit tests. The experiment only used Jest.

## What I would build next

- Rerun a failed test together with the ones before it, to name the test that causes an order problem
- A weekly summary of the worst tests and the time they cost
- Open an issue when a test enters quarantine
