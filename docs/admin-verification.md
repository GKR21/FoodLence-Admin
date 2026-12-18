# Admin verification and backend follow-up

Checks ran on 18 December 2026 using Node 24.22.1, Chromium, FastAPI from FoodLence-BackEnd `e66b508`, and a disposable PostgreSQL 16 database migrated through `0008_prediction_feedback`. All test accounts, scans and reports were synthetic.

## Results

| Check | Result |
| --- | --- |
| `npm run lint` | Passed with zero errors and warnings. |
| `npm test` | All 31 tests passed. The browser suite intercepts API requests. |
| `npm run build` | Passed. Vite warned about two `use client` directives in Lucide React. |
| Production preview | Simulated login, dashboard navigation and model matrix loading passed with the generated content policy. No loopback URLs appeared in the JS or CSS bundles. |
| Screen sizes | Checked all ten dashboard pages at widths of 320, 390, 768, 1024 and 1440 pixels. No page-level horizontal overflow. Wide tables scroll within their panels. |

The project has no separate type-check script. Screenshots show the [desktop overview](screenshots/overview.png), [tablet overview](screenshots/tablet.png), [decision confirmation](screenshots/review.png), [saved decisions](screenshots/decisions.png) and [mobile queue](screenshots/mobile-feedback.png).

## Local API checks

- A mobile account submitted two reports for different mentions through `POST /api/v1/history/{scan_id}/ingredients/{scan_ingredient_id}/feedback`. The admin queue denied the same mobile account with HTTP 403.
- The dashboard accepted a correction with an active ingredient. Two staff sessions then opened the remaining report. On psycopg2 the first rejection succeeded and the stale rejection returned HTTP 409. The queue refreshed. A fresh session showed both decisions and their original reasons. Database checks confirmed that both reviews had a reviewer and timestamp, and only the acceptance had a corrected ingredient.
- The staff directory sent a search via `POST /api/v1/admin/users/search`. The account detail and status routes under `/api/v1/admin/users/{user_id}` supported suspension and reactivation of a test mobile account. The reason appeared in account history.
- An alias submitted to `POST /api/v1/admin/kb/changes` advanced the catalog version. The saved alias and administrator appeared in `GET /api/v1/admin/kb/history`.

## Rejection failure with psycopg 3

The unmodified backend returned HTTP 500 when rejecting a report using SQLAlchemy 2.1.10 with psycopg 3. PostgreSQL could not infer the type of the null correction in the review query. The UI treats this response as unconfirmed and reloads the queue. Keep sending `corrected_ingredient_id: null` for a rejection.

For a separate backend change, update the condition in `app/api/v1/endpoints/admin_feedback.py` in the review handler.

```diff
-          AND (:corrected IS NULL OR EXISTS(
+          AND (CAST(:corrected AS uuid) IS NULL OR EXISTS(
```

A rolled-back API test with this substitution on psycopg 3 returned HTTP 200 for the first rejection and HTTP 409 for a repeat. The backend repository is unchanged. Add a backend regression test for null corrections with both drivers before release.

## Requests for the backend owner

1. Extend `GET /api/v1/admin/feedback` with optional UTC submission bounds, predicted ingredient ID and minimum and maximum saved match scores. Apply these filters before pagination. Preserve the status counts across the filtered result set and the 20-row pages. The current endpoint accepts only `status` and `page`.
2. Return the stored best match score and method, plus the accepted ingredient ID and canonical name when available. A missing score should remain null. The dashboard currently has no confidence value or accepted ingredient in a retrieved report. Review attribution stays server-side.
3. Add a staff-only paginated scan-history endpoint with date and scan ID filters, scan time, recorded processing mode, model version and match state. The overview currently returns up to ten recent scans. Keep account details and full label text out of results. The mobile history endpoint is scoped to the signed-in user.
4. For cross-page prediction search, filter the authorized prediction query before pagination and return the matching count. The existing UI explicitly searches each loaded page.

## Deployment checks

The configured HTTPS API returned HTTP 200 and `ready` from its public readiness route. A deployed dashboard origin was unavailable for the CORS and authenticated browser checks. No release was published.

On deployment, add the exact HTTPS dashboard origin to `BACKEND_CORS_ORIGINS` and check sign-in, the authenticated overview and queue, the health panel, and sign-out from that origin. Verify the review query fix on the deployment's database driver using disposable staging reports. Never use a real report for a release test.
