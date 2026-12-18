# FoodLence Admin

The staff dashboard shows registered accounts, completed scans, stored predictions, user reports, the knowledge base and saved model evaluations. Mobile scans complete independently of staff review.

The [verification notes](docs/admin-verification.md) cover the real API checks, a PostgreSQL driver issue affecting rejections, and remaining release checks.

The [desktop overview](docs/screenshots/overview.png), [review dialog](docs/screenshots/review.png), [phone queue](docs/screenshots/mobile-feedback.png) and [tablet overview](docs/screenshots/tablet.png) show synthetic data from a disposable local database.

## Run locally

1. Use Node 24 and run `npm ci` in this repository.
2. Start the FoodLence FastAPI application and PostgreSQL separately. Use a backend revision that includes the admin routers and migrations through `0008_prediction_feedback`. On an isolated development database, the backend command is `python -m alembic -c app/db/alembic.ini upgrade head`. Populate the catalog using the backend's normal setup.
3. In the backend directory, run `python -m app.create_admin` to create a dedicated staff account. Only active administrators can use this dashboard.
4. Run `npm run dev` and open the local URL printed by Vite. Leave `VITE_API_ORIGIN` blank for the local proxy to `http://127.0.0.1:8000` on `/api` and `/health`. A remote development server requires an HTTPS origin in `.env.local`.

Session tokens stay in memory. Reloading the browser, signing out or reaching token expiry requires a fresh sign-in. Only mobile accounts can be suspended or reactivated. Every status change needs a reason and confirmation.

## Finding records and reviewing results

| Task | How to use the dashboard |
| --- | --- |
| Find an inactive record | In Ingredients, Allergens or Additives, choose **Inactive** and enter a search term. **Clear filters** returns to the first page of the full catalog. |
| Trace a catalog change | In Change history, search by record, author or event number, then select **Created**, **Updated** or **Removed**. Search applies to the current page. **Older** and **Newer** keep the filters, including when the current page has no matches. |
| Review a correction | Choose **Accept correction** and search active ingredients by name, alias, slug or E-number. Select the catalog record and enter a reason. Choose **Check decision**, verify the correction, then choose **Save review**. **Back** preserves the draft. Editing the search clears the selected ingredient. |
| Find classes to investigate | In Model quality, choose the saved model version and scroll to Confusion matrix. **F1 below 100%, lowest first** ranks classes with test examples. **No test examples** shows classes with unavailable scores. You can combine either filter with a class number or ingredient name. |

The report list shows scan references. Open a report to read the submission. If a save cannot be confirmed, check **All reports** for the latest decision before trying again. After a conflict, check the refreshed queue and re-open the report if it is still pending.

In **Scan activity**, combine a result with **Low confidence only** on the latest ten scans. Use **Hide days without scans** in the separate daily breakdown. In **Prediction monitor**, the search text persists across pages and filters the currently loaded mentions. The selected period and recorded model determine the totals.

In **Model quality**, use **Compare F1 with** to see percentage point changes for matching classes with the same nonzero support and test split. Choose **Changed F1** to isolate differences. Changing the selected release resets the comparison.

In the catalog, use **View information** to inspect aliases, descriptions and mapping evidence even on inactive records. Additives also support filtering by concern level. A stale catalog or uncertain save requires a reload before another submission.

If a server sign-out fails, the dashboard clears the local session and displays a warning. Server revocation remains unconfirmed.

## Verification

```sh
npx playwright install chromium
npm run lint
npm test
npm run build
```

The Chromium tests start a separate Vite server on port 5197 and intercept API calls with test fixtures. They require no administrator credentials. The production app loads data through the configured API.

For a real integration check, use disposable test data. Submit two reports against different ingredient mentions and open the same pending report in two admin sessions. Accept one correction using an active catalog entry, then try to reject the same report from the second session. Confirm the conflict refreshes the queue and preserves the first decision. Reject the other report. Sign in again to verify both status filters, reasons and timestamps. Confirm the backend attributed both actions and stored a corrected ingredient only for the acceptance.

## Deployment

Use the Vite preset on Vercel. Each build restricts browser connections to the configured API origin. Rebuild when that origin changes. The Vercel configuration also blocks framing and disables camera, microphone and location access. Build with `npm run build` and publish `dist`. The build reads the public API origin from `.env.production`. An override for `VITE_API_ORIGIN` must be an HTTPS origin with no path, credentials or loopback address. Never put secrets in client variables.

Deploy the compatible backend first. Add the exact dashboard HTTPS origin to the backend's existing `BACKEND_CORS_ORIGINS` JSON array. Verify sign-in, overview, readiness, feedback loading and sign-out from that origin before release.

## Dashboard data

- **Overview and scans** use `GET /api/v1/admin/overview?days=7` with 7, 14 or 30 UTC days. Account counts are current totals. Comparisons use equal durations including the current partial day. The latest ten completed scans can be filtered locally. The overview shows four.
- **Readiness** uses `GET /health/ready` without a bearer token. The panel shows readiness, connectivity, engine mode, model version and timestamp, excluding internal diagnostics. Use **Check again** to refresh it.
- **Feedback** uses `GET /api/v1/admin/feedback?status=pending&page=1` with a 20-row page and server counts. The other statuses are `accepted`, `rejected` and `all`. A review posts a boolean decision, a 5–1,000 character reason and either an active ingredient ID from the catalog or null to `/api/v1/admin/feedback/{feedback_id}/review`. The backend records reviewer identity and time. Acceptance leaves scans, model weights and catalog entries unchanged.
- **Model quality** identifies the internal test split and snapshot import time. The upstream reports omit the evaluation timestamp. The dashboard shows it as unavailable.

### Backend follow-up

The integration contract was checked against FoodLence-BackEnd revision `e66b508`. See [backend changes and release checks](docs/admin-verification.md) for the rejection fix, proposed filters, missing review fields and staff scan-history route.

## Source layout

Start at `src/main.jsx` for browser startup and `src/App.jsx` for sign-in and session state.

| Folder under src | What belongs here |
| --- | --- |
| api | FastAPI requests and authentication helpers |
| components | Shared UI, login artwork and reusable charts in `charts/` |
| data | Aggregate model benchmark snapshot |
| hooks | Dashboard loading, date range, search and pagination state |
| layout | Dashboard shell, sidebar and named navigation entries |
| pages | Sign-in, overview, accounts, scans, predictions, feedback, knowledge and model quality |
| styles | Theme, layout and component styles imported in order by `index.css` |
| utils | Shared date and number formatting |

To add a screen, create its page, define its title and icon in `layout/navigation.js`, and wire it into `Sidebar.jsx` and `DashboardLayout.jsx`. Keep backend requests in `api/admin.js`.

## Model evaluation and monitoring

Run `node scripts/import-benchmarks.mjs ../FoodLence-BackEnd` when refreshing saved evaluation results. The importer checks the shared test hash and class support, exports aggregate scores and copies the original matrix images. The client bundle and matrix files are public. Keep raw examples out of both.

Prediction monitor uses the protected `GET /api/v1/admin/predictions` endpoint. It shows one best stored match per mention and a separate count of scans flagged at processing time. Current thresholds can differ from historical settings. This page is read-only and cannot measure live accuracy without verified reference labels.

## Knowledge base

Use Ingredients or Additives to manage individual records, aliases and allergen mappings. Open Allergens to manage groups and see linked ingredients. Check the source evidence before confirming a change. Adding a mapping to a neutral ingredient makes it an allergen source. Existing ingredient names, slugs, E-numbers and group codes stay fixed. Use Change history to inspect old and new values.

The dashboard reads the current catalog through the protected /api/v1/admin/kb routes. A stale catalog requires refreshing before saving. The setup uses the existing database audit triggers. No additional database migration is needed.
