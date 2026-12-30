# Measured results

Measured on 30 December 2026 on a laptop (Windows 11, Node 22). Repeat it with `npm run measure -- 50 5`; it takes about 15 minutes. The results change a little every time, because flaky tests are random.

## 50 builds of the demo shop

60 tests, 10 of them flaky on purpose. The code did not change between builds, so every red build is a false alarm.

| | |
| --- | --- |
| Red builds without FlakeHunter | 49 of 50 |
| Red builds with FlakeHunter | 0 of 50 |
| Planted flaky tests found | 9 of 10 |
| Healthy tests wrongly flagged | 0 of 50 |
| Running all tests | 1.8 s |
| Extra time for FlakeHunter | 8.5 s, nearly all of it reruns |

**The one it missed** is "customers are logged in order". It never failed in these 50 builds. FlakeHunter only sees a flaky test once it fails.

**The extra time is mostly start-up.** The shop's tests are tiny, so starting Jest again for each failure takes longer than all tests together. The cost grows with the number of failed tests, not with the size of the suite.

## Does it still catch real bugs?

A tool that turns every build green would score well above and be useless. So I broke the price calculation in the cart. Two tests failed on every try, FlakeHunter listed both as real failures, and the build was blocked.

## Fixing the ten tests, one at a time

Five builds after each fix. Every fix stays in place for the next row.

| Fix | Builds with a failed test |
| --- | --- |
| 1. Timing | 4 of 5 |
| 2. Test order | 4 of 5 |
| 3. Shared state | 5 of 5 |
| 4. Randomness | 5 of 5 |
| 5. Time zone | 4 of 5 |
| 6. Concurrency | 5 of 5 |
| 7. Floating point | 4 of 5 |
| 8. Outside service | 4 of 5 |
| 9. Open port | **0 of 5** |
| 10. Changing snapshot | **0 of 5** |

One bad test is enough to make most builds red. It only gets better at the end, when the open port, the flakiest of the ten, is fixed.

Five builds can't prove a rare problem is gone. The reason each fix works is in [Ten reasons why tests flake](docs/flaky-root-causes.md).

## Tests

27 tests: 11 for the action, 16 for the server.
