import { expect, test } from "@playwright/test";

const now = "2026-10-25T10:00:00Z";
const report = {
  feedback_id: "8aea06ad-3550-4cdc-9cef-831c31d4bfce",
  scan_id: "e0c3c7dd-6ad4-4842-9873-9052bc297f35",
  status: "pending",
  detected_text: "mllk",
  report: "Please check the label for milk.",
  prediction: "Rice",
  ml_model_version: "test-model",
  created_at: now,
  scanned_at: now,
  reporter: "Private name",
};
const button = (page, name) => page.getByRole("button", { name, exact: true });
const queue = {
  items: [report],
  counts: { pending: 1, accepted: 0, rejected: 0 },
  page: 1,
  has_more: false,
};
const json = (route, body, status = 200) =>
  route.fulfill({ status, json: body });

test.beforeEach(async ({ page }) => {
  await page.route("**/health/ready", (route) =>
    json(route, { status: "ready", database: { connected: true } }),
  );
  await page.route("**/api/v1/**", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.endsWith("/auth/admin/login")) {
      return json(route, {
        tokens: {
          access_token: "test-only",
          expires_in: 3600,
          refresh_token: "fixture",
        },
        user: { display_name: "Reviewer", is_active: true, roles: ["ADMIN"] },
      });
    }
    if (req.headers().authorization !== "Bearer test-only")
      return json(route, {}, 401);
    if (url.pathname.endsWith("/auth/logout"))
      return route.fulfill({ status: 204 });
    if (url.pathname.endsWith("/admin/overview")) {
      return json(route, {
        users: { total: 5, active: 4 },
        daily: Array.from(
          { length: Number(url.searchParams.get("days")) },
          (_, i) => ({
            day: "2026-10-" + String(i + 1).padStart(2, "0"),
            scans: 2,
            low_confidence: 1,
            safe: 2,
            caution: 0,
            unsafe: 0,
          }),
        ),
        as_of: now,
      });
    }
    if (url.pathname.endsWith("/admin/kb")) {
      return json(route, {
        ingredients: [
          {
            name: "Milk",
            slug: "milk",
            ingredient_id: "catalog-id",
            is_active: true,
          },
          {
            name: "Retired",
            slug: "retired",
            ingredient_id: "retired-id",
            is_active: false,
          },
        ],
      });
    }
    if (url.pathname.endsWith("/admin/feedback")) return json(route, queue);
    return json(route, {}, 404);
  });
});

async function login(page) {
  await page.goto("/");
  await page.getByLabel("Email address").fill("reviewer@example.test");
  await page.locator("#password").fill("test-input");
  await button(page, "Sign in").click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
}

async function review(page) {
  await login(page);
  await button(page, "User feedback").click();
  await button(page, "Review").click();
  await expect(page.getByRole("dialog")).toContainText(report.scan_id);
}

test("the dashboard requires a session, including after reload", async ({
  page,
}) => {
  await login(page);
  await page.reload();
  await expect(button(page, "Sign in")).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(0);
});

for (const status of [401, 403]) {
  test(
    "feedback access failure " + status + " clears the session",
    async ({ page }) => {
      await page.route("**/admin/feedback?*", (route) =>
        json(route, { detail: "internal error" }, status),
      );
      await login(page);
      await button(page, "User feedback").click();
      await expect(page.getByRole("alert")).toHaveText(
        status === 401
          ? "Session expired. Sign in again."
          : "Administrator access required.",
      );
      await expect(button(page, "Sign in")).toBeVisible();
    },
  );
}

test("switching the date range replaces chart values and low confidence series", async ({
  page,
}) => {
  await login(page);
  await expect(page.locator(".overviewMetrics strong").first()).toHaveText(
    "14",
  );
  await page.getByLabel("Date range").selectOption("30");
  await expect(page.locator(".overviewMetrics strong").first()).toHaveText(
    "60",
  );
  await button(page, "Low confidence").click();
  await expect(
    page.getByRole("button", { name: /1 low confidence scans/ }),
  ).toHaveCount(30);
});

test("a degraded readiness response never displays diagnostic content", async ({
  page,
}) => {
  await page.route("**/health/ready", (route) =>
    json(
      route,
      {
        database: { connected: false, error: "private diagnostic" },
        status: "degraded",
        environment: "private diagnostic",
      },
      503,
    ),
  );
  await login(page);
  await page.getByRole("button", { name: /System health.*Degraded/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Disconnected");
  await expect(page.getByRole("dialog")).not.toContainText(
    "private diagnostic",
  );
});

test("queue errors can be retried without leaking server messages", async ({
  page,
}) => {
  await page.route(
    "**/admin/feedback?*",
    (route) => json(route, { error: "internal detail" }, 500),
    { times: 1 },
  );
  await login(page);
  await button(page, "User feedback").click();
  await expect(page.getByRole("alert")).toContainText(
    "Unable to load user feedback",
  );
  await expect(page.getByRole("alert")).not.toContainText("internal detail");
  await button(page, "Retry").click();
  await expect(button(page, "Review")).toBeVisible();
  await expect(page.getByRole("table")).not.toContainText(report.reporter);
  await expect(page.getByRole("table")).not.toContainText(report.report);
  await expect(page.getByRole("table")).toContainText(report.scan_id.slice(0, 8));
});

test("server pagination and status filtering reset the queue to page one", async ({
  page,
}) => {
  const requests = [];
  await page.route("**/admin/feedback?*", (route) => {
    const { searchParams } = new URL(route.request().url());
    const n = Number(searchParams.get("page"));
    const status = searchParams.get("status");
    requests.push([status, n]);
    return json(route, {
      ...queue,
      items: status === "pending" ? [report] : [],
      page: n,
      has_more: n === 1 && status === "pending",
    });
  });
  await login(page);
  await button(page, "User feedback").click();
  await button(page, "Next").click();
  await expect(page.locator("footer")).toContainText("Page 2");
  await page.getByRole("button", { name: /Accepted/ }).click();
  await expect(page.getByText("No reports on this page.")).toBeVisible();
  expect(requests).toEqual([
    ["pending", 1],
    ["pending", 2],
    ["accepted", 1],
  ]);
});

test("acceptance requires an active catalog record and a trimmed reason", async ({
  page,
}) => {
  const decisions = [];
  await page.route("**/feedback/*/review", (route) => {
    decisions.push(route.request().postDataJSON());
    return json(route, { feedback_id: report.feedback_id, status: "accepted" });
  });
  await review(page);
  await button(page, "Accept correction").click();
  await expect(page.getByRole("option", { name: /Milk/ })).toHaveCount(1);
  await expect(page.getByRole("option", { name: /Retired/ })).toHaveCount(0);
  await page.getByLabel("Review reason").fill("     ");
  await expect(button(page, "Check decision")).toBeDisabled();
  await page.getByLabel("Review reason").fill("  Confirmed in test catalog  ");
  await expect(button(page, "Check decision")).toBeDisabled();
  await page.getByLabel("Canonical ingredient").selectOption("catalog-id");
  await button(page, "Check decision").click();
  await expect(page.locator(".confirm")).toContainText("Milk · milk");
  await button(page, "Back").click();
  await expect(page.getByLabel("Canonical ingredient")).toHaveValue("catalog-id");
  expect(decisions).toHaveLength(0);
  await button(page, "Check decision").click();
  await button(page, "Save review").click();
  await expect(page.getByText(/was accepted/)).toBeVisible();
  expect(decisions).toEqual([
    {
      accepted: true,
      reason: "Confirmed in test catalog",
      corrected_ingredient_id: "catalog-id",
    },
  ]);
});

test("a conflicting rejection refreshes the queue without resubmitting", async ({
  page,
}) => {
  let sent;
  await page.route("**/feedback/*/review", (route) => {
    sent = route.request().postDataJSON();
    return json(route, {}, 409);
  });
  await review(page);
  await page.route("**/admin/feedback?*", (route) =>
    json(route, { ...queue, items: [] }),
  );
  await button(page, "Reject report").click();
  await page.getByLabel("Review reason").fill("Duplicate report");
  await button(page, "Check decision").click();
  await button(page, "Save review").click();
  await expect(page.getByRole("alert")).toContainText(
    "report or ingredient changed",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("No reports on this page.")).toBeVisible();
  expect(sent).toEqual({
    accepted: false,
    reason: "Duplicate report",
    corrected_ingredient_id: null,
  });
});

test("the mobile drawer supports keyboard exit and report navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await button(page, "Open navigation").click();
  await expect(button(page, "Overview")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button(page, "Open navigation")).toBeFocused();
  await button(page, "Open navigation").click();
  await button(page, "User feedback").click();
  await expect(button(page, "Review")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("catalog status and search reset pagination after a refresh", async ({ page }) => {
  const ingredients = Array.from({ length: 16 }, (_, index) => ({
    ingredient_id: String(index),
    name: "Ingredient " + index,
    kind: "neutral",
    slug: "ingredient_" + index,
    aliases: index === 15 ? ["powder"] : [],
    links: [],
    is_active: index !== 15,
  }));
  await page.route("**/admin/kb", (route) =>
    json(route, { ingredients, groups: [], categories: [] }),
  );
  await login(page);
  await button(page, "Ingredients").click();
  await button(page, "Next").click();
  await expect(page.locator("footer")).toContainText("16–16 of 16");
  await page.getByLabel("Catalog status").selectOption("inactive");
  await page.getByLabel("Search catalog").fill("powder");
  await expect(button(page, "Inactive")).toBeDisabled();
  await page.getByText("View information").click();
  await expect(page.getByText("Aliases · powder")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("footer")).toContainText("1–1 of 1");
  await button(page, "Clear filters").click();
  await button(page, "Next").click();
  ingredients.pop();
  await button(page, "Refresh").click();
  await expect(page.locator("footer")).toContainText("1–15 of 15");
  await expect(button(page, "Previous")).toBeDisabled();
});

test("history paging uses the last server event even when it is filtered out", async ({ page }) => {
  const event = (id, operation) => ({
    log_id: id,
    table_name: "kb.ingredients",
    actor: "Reviewer",
    ingredient: "Milk",
    changed_at: now,
    operation,
    new_data: { name: "Milk" },
  });
  await page.route("**/admin/kb/history*", (route) => {
    const cursor = new URL(route.request().url()).searchParams.get("before");
    return json(route, {
      items: cursor === "20" ? [event(19, "U")] : [event(21, "U"), event(20, "I")],
      has_more: !cursor,
    });
  });
  await login(page);
  await button(page, "Change history").click();
  await page.getByLabel("Change type").selectOption("U");
  await page.getByLabel("Search changes on this page").fill("reviewer");
  await expect(page.getByRole("status")).toHaveText("1 of 2 changes on this page");
  await button(page, "Older").click();
  await expect(button(page, "Older")).toBeDisabled();
  await page.locator("summary").click();
  await expect(page.getByText(/Event #19/)).toBeVisible();
  await expect(page.getByLabel("Change type")).toHaveValue("U");
  await button(page, "Newer").click();
  await expect(page.getByRole("status")).toHaveText("1 of 2 changes on this page");
});

test("review lookup clears a previous correction when the search changes", async ({ page }) => {
  await page.route("**/admin/kb", (route) =>
    json(route, {
      ingredients: [
        {
          name: "Pectin",
          slug: "pectin",
          ingredient_id: "test-pectin",
          aliases: ["Apple gelling agent"],
          e_number: "E440",
          is_active: true,
        },
      ],
    }),
  );
  await review(page);
  await button(page, "Accept correction").click();
  const search = page.getByLabel("Find an ingredient");
  const choice = page.getByLabel("Canonical ingredient");
  await search.fill("GELLING");
  await choice.selectOption("test-pectin");
  await page.getByLabel("Review reason").fill("Label verified in the catalog");
  await expect(button(page, "Check decision")).toBeEnabled();
  await search.fill("unknown");
  await expect(choice).toBeDisabled();
  await expect(button(page, "Check decision")).toBeDisabled();
  await search.fill("e440");
  await expect(choice).toBeEnabled();
  await expect(choice).toHaveValue("");
  await expect(button(page, "Check decision")).toBeDisabled();
});

test("model filters keep missing examples separate from measured F1", async ({ page }) => {
  await login(page);
  await button(page, "Model quality").click();
  const filter = page.getByLabel("Filter classes");
  const scores = page.locator(".matrix tbody td:last-child");
  await filter.selectOption("missing");
  await expect(scores.first()).toHaveText("—");
  expect((await scores.allTextContents()).every((value) => value === "—")).toBe(true);
  await filter.selectOption("errors");
  await expect(scores.first()).toHaveText(/%$/);
  const values = (await scores.allTextContents()).map((s) => Number.parseFloat(s));
  expect(values.every((value) => value >= 0 && value < 100)).toBe(true);
  expect(values).toEqual([...values].sort((a, b) => a - b));
});

test("failed server sign-out is visible after the local session ends", async ({ page }) => {
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  await page.route("**/auth/logout", async (route) => {
    await pending;
    await json(route, {}, 503);
  });
  await login(page);
  await button(page, "Sign out").click();
  await expect(button(page, "Sign in")).toBeVisible();
  release();
  await expect(page.getByRole("alert")).toContainText("Server logout could not be confirmed");
  await expect(page.getByRole("navigation")).toHaveCount(0);
});

test("a mobile account cannot enter the console even after a malformed login success", async ({ page }) => {
  let overview = false;
  await page.route("**/admin/overview?*", (route) => {
    overview = true;
    return route.abort();
  });
  await page.route("**/auth/admin/login", (route) =>
    json(route, {
      tokens: { access_token: "test-only", refresh_token: "fixture", expires_in: 60 },
      user: { display_name: "Member", is_active: true, roles: ["USER"] },
    }),
  );
  await page.goto("/");
  await page.getByLabel("Email address").fill("member@example.test");
  await page.locator("#password").fill("test-input");
  await button(page, "Sign in").click();
  await expect(page.getByRole("alert")).toHaveText("Administrator access required.");
  expect(overview).toBe(false);
});

test("an ambiguous save reloads the queue once without claiming success", async ({ page }) => {
  let attempts = 0;
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  await page.route("**/feedback/*/review", async (route) => {
    attempts += 1;
    await pending;
    await json(route, { feedback_id: "another-report", status: "rejected" });
  });
  await review(page);
  await button(page, "Reject report").click();
  await page.getByLabel("Review reason").fill("Duplicate report");
  await button(page, "Check decision").click();
  await button(page, "Save review").click();
  await expect(button(page, "Saving…")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  release();
  await expect(page.getByRole("alert")).toContainText("Could not confirm");
  await expect(button(page, "Review")).toBeVisible();
  expect(attempts).toBe(1);
});

test("catalog retry and validation keep the draft for correction", async ({ page }) => {
  await page.route("**/admin/kb", (route) => route.abort(), { times: 1 });
  await page.route("**/feedback/*/review", (route) => json(route, {}, 422));
  await review(page);
  await button(page, "Accept correction").click();
  await expect(page.getByRole("alert")).toContainText("Could not load");
  await button(page, "Retry catalog").click();
  await page.getByLabel("Canonical ingredient").selectOption("catalog-id");
  await page.getByLabel("Review reason").fill("Verified the label");
  await button(page, "Check decision").click();
  await button(page, "Save review").click();
  await expect(page.getByRole("alert")).toContainText("Check the selected ingredient");
  await expect(page.getByLabel("Review reason")).toHaveValue("Verified the label");
});

test("a persisted decision opens read-only and renders submitted text literally", async ({ page }) => {
  const text = "<img src=x onerror=alert(1)>";
  await page.route("**/admin/feedback?*", (route) =>
    json(route, {
      ...queue,
      items: [{ ...report, status: "accepted", reviewed_at: now, review_reason: "Verified", report: text }],
      counts: { pending: 0, accepted: 1, rejected: 0 },
    }),
  );
  await login(page);
  await button(page, "User feedback").click();
  await page.getByRole("button", { name: /Accepted/ }).click();
  await button(page, "Details").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(text);
  await expect(dialog).toContainText("Verified");
  await expect(dialog.locator("img, form")).toHaveCount(0);
});

test("account search stays in POST and stale changes require a fresh confirmation", async ({ page }) => {
  const account = {
    user_id: "member-1", display_name: "Example", is_active: true, is_admin: false,
    created_at: now, email: "e***@example.test", scans: 2,
  };
  const searches = [];
  await page.route("**/admin/users/search", (route) => {
    expect(route.request().method()).toBe("POST");
    searches.push(route.request().postDataJSON());
    return json(route, { items: [account], has_more: false });
  });
  let version = 2;
  await page.route("**/admin/users/member-1", (route) =>
    json(route, { ...account, version, manageable: true, history: [] }),
  );
  await page.route("**/admin/users/member-1/status", (route) => {
    const body = route.request().postDataJSON();
    expect(body).toEqual({ active: false, reason: "Policy review", confirmed: true, version });
    if (version === 2) {
      version++;
      return json(route, {}, 409);
    }
    account.is_active = false;
    return json(route, account);
  });
  await login(page);
  await button(page, "Users").click();
  await expect(button(page, "View details")).toBeVisible();
  const input = page.getByLabel("Name or email");
  await input.fill("example@example.test");
  await button(page, "Search").click();
  await expect(page.getByRole("status")).toContainText("Filtered accounts");
  expect(searches.at(-1)).toEqual({ query: "example@example.test", page: 1 });
  await button(page, "Clear").click();
  await expect(input).toHaveValue("");
  await button(page, "View details").click();
  expect(searches.at(-1)).toEqual({ query: "", page: 1 });
  for (const attempt of [1, 2]) {
    await page.getByLabel("Reason for change").fill("Policy review");
    await button(page, "Review change").click();
    await button(page, "Confirm suspend").click();
    if (attempt === 1) {
      await expect(page.getByRole("alert")).toContainText("has changed");
      await button(page, "Reload account").click();
      await expect(page.getByLabel("Reason for change")).toHaveValue("");
    }
  }
  await expect(page.getByText("Account suspended.")).toBeVisible();
  await expect(page.getByRole("table")).toContainText("Inactive");
});

test("F1 comparisons use matching test coverage and reset on release change", async ({ page }) => {
  await login(page);
  await button(page, "Model quality").click();
  const compare = page.getByLabel("Compare F1 with");
  await compare.selectOption({ index: 1 });
  await page.getByLabel("Search class index").fill("all purpose flour");
  await page.getByLabel("Filter classes").selectOption("changed");
  await expect(page.locator(".matrix tbody tr")).toContainText("100.00 pp");
  await page.getByLabel("Search class index").clear();
  await page.getByLabel("Filter classes").selectOption("missing");
  await expect(page.locator(".matrix tbody td:last-child").first()).toHaveText("—");
  await page.locator(".versions button").nth(1).click();
  await expect(compare).toHaveValue("");
  await expect(page.getByLabel("Filter classes")).toHaveValue("all");
});

test("a catalog conflict requires reloading and reviewing a new revision", async ({ page }) => {
  let version = 1;
  const ingredient = {
    ingredient_id: "demo", name: "Milk", slug: "milk", kind: "neutral",
    aliases: [], links: [], is_active: true, explanation: "Original text",
  };
  await page.route("**/admin/kb", (route) =>
    json(route, { ingredients: [ingredient], groups: [], categories: [], version }),
  );
  await page.route("**/admin/kb/changes", (route) => {
    const payload = route.request().postDataJSON();
    expect(payload.confirmed).toBe(true);
    expect(payload.version).toBe(version);
    expect(payload.change.explanation).toBe("Updated record");
    version++;
    if (version === 2) {
      ingredient.explanation = "Concurrent edit";
      return json(route, {}, 409);
    }
    return json(route, { version });
  });
  await login(page);
  await button(page, "Ingredients").click();
  for (const attempt of [1, 2]) {
    await button(page, "Manage").click();
    const explanation = page.getByLabel("Explanation");
    if (attempt === 1) {
      await explanation.fill("    ");
      await button(page, "Review change").click();
      await expect(page.getByRole("alert")).toContainText("spaces");
    } else {
      await expect(explanation).toHaveValue("Concurrent edit");
    }
    await explanation.fill("  Updated record  ");
    await button(page, "Review change").click();
    await button(page, "Confirm and save").click();
    if (attempt === 1) {
      await expect(button(page, "Confirm and save")).toHaveCount(0);
      await button(page, "Reload catalog").click();
    }
  }
  await expect(page.getByText(/Change saved/)).toBeVisible();
});

test("keyboard users can bypass navigation and return from the profile panel", async ({ page }) => {
  await login(page);
  await button(page, "Skip to content").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  const account = button(page, "Account menu for Reviewer");
  await account.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#profilePanel button")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();
  await expect(account).toHaveAttribute("aria-expanded", "false");
});

test("mention search survives paging and a shrinking result set", async ({ page }) => {
  let shrink = false;
  const requests = [];
  await page.route("**/admin/predictions?*", (route) => {
    const params = new URL(route.request().url()).searchParams;
    const n = Number(params.get("page"));
    requests.push(n);
    const mention = {
      phrase: n === 1 ? "salt" : "sugar", time: now, flag: "low",
      method: "model", score: 0, version: "test",
    };
    return json(route, {
      as_of: now, versions: ["test"], low: shrink ? 1 : 21, unmatched: 0,
      scans: 2, mentions: 21, flagged_scans: 1, threshold: 0.9, model_matches: 21,
      items: shrink && n === 2 ? [] : [mention],
    });
  });
  await login(page);
  await button(page, "Prediction monitor").click();
  const search = page.getByLabel("Search mentions on this page");
  await search.fill("sugar");
  await expect(page.getByText("No matching mentions on this page.")).toBeVisible();
  await button(page, "Next").click();
  await expect(page.getByRole("table")).toContainText("sugar");
  await expect(page.getByRole("table")).toContainText("0.00%");
  shrink = true;
  await button(page, "Refresh").click();
  await expect(page.locator("footer")).toContainText("Page 1 of 1");
  await expect(search).toHaveValue("sugar");
  await button(page, "Clear search").click();
  await expect(page.getByRole("table")).toContainText("salt");
  expect(requests).toEqual([1, 2, 2, 1]);
});

test("a queue that shrinks under another reviewer returns to the last page", async ({ page }) => {
  let changed = false;
  await page.route("**/admin/feedback?*", (route) => {
    const n = Number(new URL(route.request().url()).searchParams.get("page"));
    return json(route, {
      ...queue, page: n, has_more: n === 1 && !changed,
      counts: { ...queue.counts, pending: changed ? 1 : 21 },
      items: changed && n === 2 ? [] : [report],
    });
  });
  await login(page);
  await button(page, "User feedback").click();
  await button(page, "Next").click();
  await expect(page.locator("footer")).toContainText("Page 2");
  changed = true;
  await button(page, "Refresh").click();
  await expect(page.locator("footer")).toContainText("Page 1");
  await expect(button(page, "Review")).toBeVisible();
});

test("returning to an expired review closes the dialog and ends the session once", async ({ page }) => {
  let logouts = 0;
  await page.route("**/auth/logout", (route) => {
    logouts++;
    return route.fulfill({ status: 204 });
  });
  await page.clock.install({ time: new Date(now) });
  await review(page);
  await page.clock.setFixedTime(new Date(Date.parse(now) + 7200000));
  await page.evaluate(() => {
    window.dispatchEvent(new Event("pageshow"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByRole("alert")).toHaveText("Session expired. Sign in again.");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect.poll(() => logouts).toBe(1);
});

test("a delayed sign-out failure cannot replace a newer administrator session", async ({ page }) => {
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  await page.route("**/auth/logout", async (route) => {
    await pending;
    await json(route, {}, 500);
  });
  await login(page);
  await button(page, "Sign out").click();
  await page.getByLabel("Email address").fill("reviewer@example.test");
  await page.locator("#password").fill("test-input");
  await button(page, "Sign in").click();
  await expect(page.getByRole("navigation")).toBeVisible();
  const completed = page.waitForResponse("**/auth/logout");
  release();
  await completed;
  await button(page, "User feedback").click();
  await expect(button(page, "Review")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("recent scan filters intersect and daily paging resets when empty days are hidden", async ({ page }) => {
  await login(page);
  await page.route("**/admin/overview?*", (route) => {
    const daily = Array.from({ length: 14 }, (_, i) => ({
      day: "2026-10-" + String(i + 12).padStart(2, "0"),
      scans: i === 13 ? 3 : 0,
      safe: i === 13 ? 2 : 0, unsafe: 0, caution: i === 13 ? 1 : 0,
      low_confidence: i === 13 ? 2 : 0,
    }));
    return json(route, {
      as_of: now, daily, ingredients: [],
      recent: [
        { scanned_at: now, safety_result: "safe", is_low_confidence: true, processing_ms: 19 },
        { scanned_at: now, safety_result: "safe", is_low_confidence: false, processing_ms: 31 },
        { scanned_at: now, safety_result: "caution", is_low_confidence: true, processing_ms: 57 },
      ],
    });
  });
  await button(page, "Scan activity").click();
  await page.getByLabel("Date range").selectOption("14");
  await expect(page.locator(".periodSource")).toContainText("2026-10-12 00:00 to 2026-10-25 10:00 UTC");
  await page.getByLabel("Filter recent scans").selectOption("safe");
  await button(page, "Low confidence only").click();
  const recent = page.getByRole("table", { name: "Recent completed scans" });
  await expect(recent.locator("tbody tr")).toHaveCount(1);
  await expect(recent).toContainText("19 ms");
  await button(page, "Next").click();
  await expect(page.locator("footer")).toContainText("11–14 of 14");
  await button(page, "Hide days without scans").click();
  await expect(page.getByRole("table", { name: "Daily scan totals" })).toContainText("2026-10-25");
  await expect(page.locator("footer")).toHaveCount(0);
});

test("a failed rejection cannot leak diagnostics or report success", async ({ page }) => {
  await page.route("**/feedback/*/review", (route) =>
    json(route, { error: { details: "private database exception" } }, 500),
  );
  await review(page);
  await button(page, "Reject report").click();
  await page.getByLabel("Review reason").fill("Insufficient information");
  await button(page, "Check decision").click();
  await button(page, "Save review").click();
  await expect(page.getByRole("alert")).toContainText("Could not confirm");
  await expect(page.locator("body")).not.toContainText("private database exception");
  await expect(page.locator("body")).not.toContainText("was rejected");
  await expect(button(page, "Review")).toBeVisible();
});

test("tablet additive filters combine category and concern level", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.route("**/admin/kb", (route) =>
    json(route, {
      categories: [{ id: 1, name: "Thickener" }, { id: 2, name: "Colour" }],
      groups: [],
      ingredients: [1, 2, 3].map((id) => ({
        name: "Item " + id, ingredient_id: String(id), kind: "additive",
        category: id === 3 ? 2 : 1, concern: id === 1 ? 1 : 2,
        is_active: true, aliases: [], links: [],
      })),
    }),
  );
  await login(page);
  await button(page, "Open navigation").click();
  await button(page, "Additives").click();
  await page.getByLabel("Filter catalog").selectOption("1");
  await page.getByLabel("Concern level").selectOption("2");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.getByRole("table")).toContainText("Item 2");
  await button(page, "Clear filters").click();
  await expect(page.locator("tbody tr")).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
