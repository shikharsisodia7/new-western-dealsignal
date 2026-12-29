import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Fails a test if the page logs an error or any request fails, whatever the test is about. */
test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  (page as Page & { problems?: string[] }).problems = problems;
});
test.afterEach(async ({ page }, info) => {
  if (info.title.includes("[expects errors]")) return;
  expect((page as Page & { problems?: string[] }).problems).toEqual([]);
});

const topAddresses = (page: Page) =>
  page.getByRole("region", { name: "Top three" }).getByRole("heading").allTextContents();
const savedResponse = (page: Page, path = "/api/shortlist/") =>
  page.waitForResponse((r) => r.url().includes(path) && r.status() === 204);
const listed = (page: Page) => page.getByText(/^Showing \d+ of 30 listings$/);

test("Maya finds, checks, saves and compares three deals", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Look at these three first");
  expect(await topAddresses(page)).toEqual(["1238 Ash Dr", "754 Mesquite Dr", "2765 Walnut Dr"]);

  await page.getByRole("region", { name: "Top three" }).getByRole("link", { name: "754 Mesquite Dr" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("754 Mesquite Dr");
  await expect(page.getByText("Ranks #2 of 25.")).toBeVisible();
  await expect(page.getByRole("row", { name: /^Net profit/ })).toContainText("$105,842");
  await expect(page.getByRole("heading", { name: "Verify before you act" })).toBeVisible();

  let saved = savedResponse(page);
  await page.getByRole("button", { name: "Save 754 Mesquite Dr" }).click();
  await saved;
  await page.reload();
  await expect(page.getByRole("button", { name: "Remove 754 Mesquite Dr" })).toBeVisible();

  await page.getByRole("link", { name: "Back to deals" }).click();
  saved = savedResponse(page);
  await page.getByRole("region", { name: "Top three" }).getByRole("button", { name: "Save 1238 Ash Dr" }).click();
  await saved;

  await page.getByRole("link", { name: /^Shortlist/ }).click();
  await expect(page.getByRole("heading", { name: "Side by side" })).toBeVisible();
  await expect(page.getByRole("row", { name: /^ROI/ })).toContainText("50.7% (best)");
  await expect(page.getByRole("row", { name: /^Net profit/ })).toContainText("$105,842 (best)");

  saved = savedResponse(page);
  await page.getByRole("button", { name: "Remove 754 Mesquite Dr" }).click();
  await saved;
  await page.reload();
  await expect(page.getByRole("button", { name: "Remove 1238 Ash Dr" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove 754 Mesquite Dr" })).toHaveCount(0);
});

test("switching strategy changes the metrics, the ranking and survives a refresh", async ({ page }) => {
  await page.goto("/");
  const saved = savedResponse(page, "/api/settings");
  await page.getByRole("button", { name: "Buy and hold" }).click();
  expect((await topAddresses(page))[0]).toBe("754 Mesquite Dr");
  await expect(page.getByRole("region", { name: "Top three" }).getByText("Yield on cost").first()).toBeVisible();
  await saved;
  await page.reload();
  await expect(page.getByRole("button", { name: "Buy and hold" })).toHaveAttribute("aria-pressed", "true");
});

test("ranking by net profit puts the biggest profit first", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("group", { name: "Rank by" }).getByRole("button", { name: "Net profit" }).click();
  expect((await topAddresses(page))[0]).toBe("754 Mesquite Dr");
});

test("filters narrow the list, explain an empty result, and reset", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Location").selectOption("TX");
  await expect(listed(page)).toHaveText("Showing 14 of 30 listings");
  await page.getByLabel("Highest price").fill("$150,000");
  await expect(listed(page)).toHaveText("Showing 4 of 30 listings");
  await page.getByLabel("Highest price").fill("1");
  await expect(page.getByText("No listings match these filters")).toBeVisible();
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(listed(page)).toHaveText("Showing 30 of 30 listings");
});

test("a return limit does not carry over to the other strategy", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Lowest ROI (%)").fill("20");
  await expect(listed(page)).toHaveText("Showing 11 of 30 listings");
  await page.getByRole("button", { name: "Buy and hold" }).click();
  await expect(listed(page)).toHaveText("Showing 30 of 30 listings");
  await page.getByLabel("Highest price").fill("cheap");
  await expect(page.getByText("Enter a number", { exact: true })).toBeVisible();
});

test("search and filter chips narrow the list and can be removed one by one", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Search" }).fill("houston");
  await page.getByRole("button", { name: "Meets my target" }).click();
  const chips = page.getByRole("list", { name: "Active filters" });
  await expect(chips.getByRole("button", { name: /^Remove filter/ })).toHaveCount(2);
  const both = Number((await listed(page).textContent())!.match(/\d+/)![0]);
  await chips.getByRole("button", { name: "Remove filter: Meets target" }).click();
  const searchOnly = Number((await listed(page).textContent())!.match(/\d+/)![0]);
  expect(searchOnly).toBeGreaterThan(both);
  await chips.getByRole("button", { name: "Clear all" }).click();
  await expect(listed(page)).toHaveText("Showing 30 of 30 listings");
});

test("column headings sort the table and say so", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones sort with a menu");
  await page.goto("/");
  const first = page.getByRole("table").getByRole("rowheader").first();
  const price = page.getByRole("columnheader", { name: "Price" });
  await price.getByRole("button").click();
  await expect(price).toHaveAttribute("aria-sort", "ascending");
  await expect(first).toContainText("4166 Pine Ave");
  await price.getByRole("button").click();
  await expect(price).toHaveAttribute("aria-sort", "descending");
  await expect(first).toContainText("5718 Elm Blvd");
});

test("the sidebar stays collapsed after a refresh", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones use tabs");
  await page.goto("/");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Assumptions" })).toBeVisible();
});

test("the comparison names trade-offs and never praises a loss", async ({ page }) => {
  for (const [id, address] of [
    ["P010", "8936 Ash Blvd"],
    ["P014", "3973 Cedar Ln"],
  ]) {
    await page.goto(`/property/${id}`);
    const saved = savedResponse(page);
    await page.getByRole("button", { name: `Save ${address}` }).click();
    await saved;
  }
  await page.getByRole("link", { name: "Compare saved" }).click();
  await expect(page.getByText("Every one loses money")).toHaveCount(3);
  await expect(page.getByRole("row", { name: /^Net profit/ })).not.toContainText("(best)");
});

test("a scenario changes results everywhere and can be undone", async ({ page }) => {
  await page.goto("/property/P021");
  await expect(page.getByText("47.0% ROI")).toBeVisible();
  await page.getByLabel(/^After-repair value/).fill("-10");
  await expect(page.getByText("32.3% ROI")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Scenario on:" })).toContainText("ARV \u221210%");
  await page.getByRole("link", { name: "Back to deals" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Scenario on:" })).toBeVisible();
  await page.getByRole("button", { name: "Back to baseline" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Scenario on:" })).toHaveCount(0);
});

test("a square in the sensitivity grid sets the scenario, and the reset clears it", async ({ page }) => {
  await page.goto("/property/P021");
  const square = page.getByRole("button", { name: "Repairs +20%, ARV \u221210%: 29.2%" });
  await square.click();
  await expect(square).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("a 29.2% ROI")).toBeVisible();
  await page.getByRole("button", { name: "Reset to baseline" }).click();
  await expect(page.getByText("a 47.0% ROI")).toBeVisible();
});

test("filtering a long list does not make the page jump", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Search" });
  await search.click();
  await page.getByRole("heading", { name: "All listings" }).evaluate((h) => h.scrollIntoView());
  const before = await search.boundingBox();
  await search.fill("dallas");
  await expect(listed(page)).toHaveText("Showing 3 of 30 listings");
  expect(Math.abs((await search.boundingBox())!.y - before!.y)).toBeLessThan(2);
});

test("editing an assumption re-ranks, rejects nonsense, and restores", async ({ page }) => {
  await page.goto("/assumptions");
  const selling = page.getByLabel("Selling costs");
  await selling.fill("200");
  await selling.blur();
  await expect(page.getByText("Enter a number from 0 to 25. Still using 8.")).toBeVisible();
  await expect(selling).toHaveValue("8");
  await selling.fill("20");
  await selling.blur();
  await page.getByRole("link", { name: "Discover deals" }).click();
  await expect(page.getByRole("region", { name: "Top three" }).getByText("50.7%")).toHaveCount(0);
  await page.getByRole("link", { name: "Assumptions" }).click();
  await page.getByRole("button", { name: "Restore defaults" }).click();
  await expect(selling).toHaveValue("8");
});

test("a new visitor's quick saves all land in one shortlist", async ({ page }) => {
  await page.goto("/");
  const top = page.getByRole("region", { name: "Top three" });
  const responses = Promise.all(["P023", "P021", "P004"].map((id) => savedResponse(page, `/api/shortlist/${id}`)));
  for (const a of ["1238 Ash Dr", "754 Mesquite Dr", "2765 Walnut Dr"])
    await top.getByRole("button", { name: `Save ${a}` }).click();
  await responses;
  await page.reload();
  await expect(page.getByRole("link", { name: "Shortlist (3)" })).toBeVisible();
});

test("a failed save is undone and explained [expects errors]", async ({ page }) => {
  await page.goto("/");
  await page.route("**/api/shortlist/**", (r) => r.fulfill({ status: 500, body: "{}" }));
  await page.getByRole("region", { name: "Top three" }).getByRole("button", { name: "Save 754 Mesquite Dr" }).click();
  await expect(page.getByText("Could not save that listing. Please try again.")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Top three" }).getByRole("button", { name: "Save 754 Mesquite Dr" }),
  ).toBeVisible();
});

test("quick clicks that both fail end on what the server holds [expects errors]", async ({ page }) => {
  await page.goto("/");
  let release = () => {};
  const bothClicked = new Promise<void>((done) => (release = done));
  await page.route("**/api/shortlist/**", async (r) => {
    await bothClicked;
    await r.fulfill({ status: 500, body: "{}" });
  });
  const top = page.getByRole("region", { name: "Top three" });
  await top.getByRole("button", { name: "Save 754 Mesquite Dr" }).click();
  await top.getByRole("button", { name: "Remove 754 Mesquite Dr" }).click();
  release();
  await expect(page.getByText("Could not remove that listing. Please try again.")).toBeVisible();
  await expect(top.getByRole("button", { name: "Save 754 Mesquite Dr" })).toBeVisible();
});

test("a verdict on target never asks for money off", async ({ page }) => {
  await page.goto("/property/P015");
  await page.getByRole("button", { name: "Buy and hold" }).click();
  await expect(page.getByText("Meets your 7% yield target")).toBeVisible();
  await expect(page.getByText("The asking price is about the most to pay")).toBeVisible();
  await expect(page.getByText(/off the asking price/)).toHaveCount(0);
});

test("an unknown listing is a real 404 [expects errors]", async ({ page }) => {
  const response = await page.goto("/property/NOPE");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
});

test("works by keyboard alone", async ({ page, isMobile, browserName }) => {
  test.skip(isMobile, "keyboard check runs on desktop");
  await page.goto("/");
  // Safari skips links on Tab unless Option is held or a setting is changed.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.getByRole("button", { name: "Buy and hold" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Buy and hold" })).toHaveAttribute("aria-pressed", "true");
});

for (const path of ["/", "/property/P021", "/property/P010", "/shortlist", "/assumptions"]) {
  test(`${path} has no accessibility violations and no sideways scroll`, async ({ page }) => {
    await page.goto(path);
    if (path === "/shortlist") {
      await page.goto("/");
      const responses = Promise.all(["P023", "P021", "P004"].map((id) => savedResponse(page, `/api/shortlist/${id}`)));
      for (const a of ["1238 Ash Dr", "754 Mesquite Dr", "2765 Walnut Dr"])
        await page
          .getByRole("region", { name: "Top three" })
          .getByRole("button", { name: `Save ${a}` })
          .click();
      await responses;
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Side by side" })).toBeVisible();
    }
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}
