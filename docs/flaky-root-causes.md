# Ten reasons why tests flake

The demo shop has 60 tests. Ten of them are flaky on purpose, one for each common cause.

FlakeHunter found nine of them in 50 builds, all in the same way: the test failed, was run again on its own on the same code, and passed. The tenth, number 6, never failed in those builds. That proves the code didn't change, so the test (or something around it) isn't reliable. It can't say *why*, but the way a test behaves is a hint:

- **Passes every time on its own:** look at what runs before it. Causes 2, 3 and 9.
- **Fails now and then on its own too:** look at time, chance and the network. The other seven.

## 1. Timing

**Test:** "a mail is sent" in [mailer.test.js](../demo/tests/mailer.test.js)

**Why it flakes:** The test starts sending a mail, sleeps 35 ms and checks the result. Sending takes 5 to 40 ms, so now and then the check comes too early.

**The fix:** Wait for the thing itself, not for a guess of how long it takes. A longer sleep only makes the failure rarer and the suite slower.

```diff
-const { setTimeout: sleep } = require('node:timers/promises');
-  sendMail('ana@example.com', 'Welcome');
-  await sleep(35);
+  await sendMail('ana@example.com', 'Welcome');
```

[Full patch](../demo/fixes/01-timing.patch)

## 2. Test order

**Test:** "a customer with one order" in [orders.test.js](../demo/tests/orders.test.js)

**Why it flakes:** Two tests use the customer Gus. If the test with two orders runs first, Gus has three orders instead of one. It only shows up because Jest runs the tests in random order (`randomize: true`).

**The fix:** Every test uses its own customer. The second test could also become stricter, because it no longer had to accept leftovers.

```diff
-  placeOrder('Gus', 30);
-  placeOrder('Gus', 45);
-  expect(findOrders('Gus').length).toBeGreaterThanOrEqual(2);
+  placeOrder('Hal', 30);
+  placeOrder('Hal', 45);
+  expect(findOrders('Hal')).toHaveLength(2);
```

[Full patch](../demo/fixes/02-test-order.patch)

## 3. Shared state

**Test:** "prices in the default currency" in [settings.test.js](../demo/tests/settings.test.js)

**Why it flakes:** Another test switches the shop's currency to euros and never switches it back. Everything that runs after it sees euros.

**The fix:** Reset the shared setting after each test.

```diff
+
+afterEach(() => {
+  settings.currency = 'CAD';
+});
```

[Full patch](../demo/fixes/03-shared-state.patch)

## 4. Randomness without a seed

**Test:** "the order is mixed" in [recommend.test.js](../demo/tests/recommend.test.js)

**Why it flakes:** The test expects a shuffled list to differ from the original. With three products, one shuffle in six gives the original order.

**The fix:** Let the caller pass the random function. The test passes a fixed one and can check the exact order.

```diff
-function recommend(products, currentId) {
+function recommend(products, currentId, random = Math.random) {
-    const j = Math.floor(Math.random() * (i + 1));
+    const j = Math.floor(random() * (i + 1));
-  expect(recommend(products, 'mug').map(({ id }) => id)).not.toEqual(['cap', 'pen', 'bag']);
+  expect(recommend(products, 'mug', () => 0).map(({ id }) => id)).toEqual(['pen', 'bag', 'cap']);
```

[Full patch](../demo/fixes/04-randomness.patch)

## 5. Date and time zone

**Test:** "today's label" in [delivery.test.js](../demo/tests/delivery.test.js)

**Why it flakes:** The label uses the UTC date, the test uses the local date. They differ for part of every day in most time zones. `jest.config.js` picks a time zone per run, like a team spread around the world.

**The fix:** Compare UTC with UTC.

```diff
-  const today = String(new Date().getDate()).padStart(2, '0');
+  const today = String(new Date().getUTCDate()).padStart(2, '0');
```

[Full patch](../demo/fixes/05-time-zone.patch)

## 6. Concurrency

**Test:** "customers are logged in order" in [stock.test.js](../demo/tests/stock.test.js)

**Why it flakes:** Two reservations run at the same time, and the test expects the one that started first to finish first. Nothing guarantees that.

**The fix:** Wait for the first before starting the second. If the order doesn't matter, compare without it.

```diff
-const { setTimeout: sleep } = require('node:timers/promises');
-  const ana = stock.reserve('mug', 'Ana');
-  await sleep(6);
-  await Promise.all([ana, stock.reserve('mug', 'Ben')]);
+  await stock.reserve('mug', 'Ana');
+  await stock.reserve('mug', 'Ben');
```

[Full patch](../demo/fixes/06-concurrency.patch)

## 7. Floating point

**Test:** "total of a few stickers" in [cart.test.js](../demo/tests/cart.test.js)

**Why it flakes:** Computers can't store 0.1 exactly, so 3 × 0.1 gives 0.30000000000000004. The test buys a random number of stickers, and 3 is the unlucky one.

**The fix:** This one is a bug in the shop, not only in the test. The cart now counts in whole cents.

```diff
-    return [...this.items.values()].reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
+    const cents = ({ product, quantity }) => Math.round(product.price * 100) * quantity;
+    return [...this.items.values()].reduce((sum, item) => sum + cents(item), 0) / 100;
```

[Full patch](../demo/fixes/07-floating-point.patch)

## 8. Outside service

**Test:** "converting to pounds" in [exchange.test.js](../demo/tests/exchange.test.js)

**Why it flakes:** The test calls the real exchange-rate service, which is sometimes down. The demo has a stand-in that fails one time in five.

**The fix:** Pass in a fixed rate. Whether the real service works is a job for monitoring, not for a unit test.

```diff
-  expect(await convert(100, 'GBP')).toBe(58);
+  expect(await convert(100, 'GBP', async () => 0.58)).toBe(58);
```

[Full patch](../demo/fixes/08-outside-service.patch)

## 9. Something left open

**Test:** "an open shop" in [statusPage.test.js](../demo/tests/statusPage.test.js)

**Why it flakes:** Another test starts a server on port 48123 and never closes it. If it runs first, the port is taken (`EADDRINUSE`).

**The fix:** Close what you open. The setting `forceExit: true` in `jest.config.js` had been hiding Jest's own warning about this.

```diff
-  await startStatusPage(PORT, () => true);
+  const server = await startStatusPage(PORT, () => true);
+  await new Promise((resolve) => server.close(resolve));
```

[Full patch](../demo/fixes/09-open-port.patch)

## 10. Snapshot of a changing value

**Test:** "the whole receipt" in [receipt.test.js](../demo/tests/receipt.test.js)

**Why it flakes:** The snapshot contains the entire receipt, but one receipt in five has an extra line asking for feedback.

**The fix:** Fix the changing part, so the snapshot only covers what should stay the same.

```diff
-  expect(printReceipt(items)).toMatchSnapshot();
+  expect(printReceipt(items, false)).toMatchSnapshot();
```

[Full patch](../demo/fixes/10-changing-snapshot.patch)

To try a fix: `git apply --directory=demo demo/fixes/01-timing.patch`
