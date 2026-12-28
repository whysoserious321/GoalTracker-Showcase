// Run with Node.js, playwright-core and installed Chrome: node tests/smoke.cjs
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const url = require("node:url").pathToFileURL(
  require("node:path").resolve(__dirname, "../docs/index.html"),
).href;
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [320, 390, 801, 1280]) {
      const p = await b.newPage({
        viewport: { width, height: 850 },
        timezoneId: "America/Los_Angeles",
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (!r.url().startsWith("file:")) errors.push(r.url());
      });
      await p.goto(url);
      const last = p.locator("#rows button").last();
      const streak = async (s) =>
        assert.equal(await p.locator("h1").innerText(), s);
      await streak("6 days");
      await last.click();
      await streak("5 days");
      await p.reload();
      await streak("5 days");
      await last.click();
      await streak("0 days");
      await last.click();
      await streak("6 days");
      await p.locator("#grid button").last().click();
      assert.match(await p.locator("#detail").innerText(), /28 Jun · Done/);
      await p.keyboard.press("ArrowUp");
      assert.match(await p.locator("#detail").innerText(), /27 Jun/);
      for (let i = 0; i < 3; i++) {
        await p.locator("nav button").nth(i).click();
        assert.equal(
          await p.locator("#grid button").count(),
          i === 2 ? 32 : 112,
        );
        assert.equal(await p.locator("#rows button").count(), i === 2 ? 4 : 7);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        for (const row of await p.locator("#rows button").all()) {
          const old = await row.innerText();
          for (let n = 0; n < 3; n++) await row.click();
          assert.equal(await row.innerText(), old);
        }
      }
      await streak("0 weeks");
      await last.click();
      await streak("3 weeks");
      await p.locator("#reset").click();
      await streak("6 days");
      await p.locator("nav button").last().click();
      await streak("0 weeks");
      await p.addInitScript(() =>
        Object.defineProperty(window, "localStorage", {
          get() {
            throw Error("disabled");
          },
        }),
      );
      await p.reload();
      await last.click();
      await streak("5 days");
      assert.match(await p.locator("aside").innerText(), /until reload/);
      assert.deepEqual(errors, []);
      await p.close();
      console.log(width, "passed");
    }
  } finally {
    await b.close();
  }
})();
