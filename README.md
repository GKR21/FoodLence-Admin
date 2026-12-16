# FoodLence Admin

Use Node 24 and run `npm ci` followed by `npm run dev`. Vite proxies /api to the local FastAPI server on port 8000. Sign in with an active ADMIN account.

For Vercel, import this repository using Vite, run `npm run build` and publish `dist`. The production build reads the public Railway origin from .env.production. Set VITE_API_ORIGIN in Vercel to override it. Never put secrets in client variables. Add the exact deployed dashboard HTTPS origin to the existing BACKEND_CORS_ORIGINS JSON array on Railway. Deploy the backend admin routes before signing in.

Account changes require the backend migration 0007_admin_account_events. Only mobile accounts can be suspended or reactivated. Every change requires a reason and confirmation. The `src/data/benchmark.json` file holds aggregate results from the backend v0.4.0 final_evaluation_report.json. Update this snapshot when releasing a new evaluated model. Its contents are public in the client bundle. No approval step is involved in mobile scans.
Create a separate staff account in the backend with `python -m app.create_admin`. Mobile credentials cannot sign in here. Administrators sign in again when the access token expires.

## Source layout

Start at `src/main.jsx` for browser startup and `src/App.jsx` for sign-in and session state.

| Folder under src | What belongs here |
| --- | --- |
| api | FastAPI requests and authentication helpers |
| components | Shared UI, login artwork and reusable charts in `charts/` |
| data | Aggregate model benchmark snapshot |
| hooks | Dashboard loading, date range, search and pagination state |
| layout | Dashboard shell, sidebar and named navigation entries |
| pages | Login, overview, users, scan activity and model quality screens |
| styles | Theme, layout and component styles imported in order by `index.css` |
| utils | Shared date and number formatting |

To add a screen, create its page, define its title and icon in `layout/navigation.js`, and wire it into `Sidebar.jsx` and `DashboardLayout.jsx`. Keep backend requests in `api/admin.js`.

## Model evaluation and monitoring

Run `node scripts/import-benchmarks.mjs ../FoodLence-Backend` when refreshing saved evaluation results. The importer checks the shared test hash and class support, exports aggregate scores and copies the original matrix images. The client bundle and matrix files are public. Keep raw examples out of both.

Prediction monitor uses the protected `GET /api/v1/admin/predictions` endpoint. It shows one best stored match per mention and a separate count of scans flagged at processing time. Current thresholds can differ from historical settings. This page is read-only and cannot measure live accuracy without verified reference labels.

## Knowledge base

Use Ingredients or Additives to manage individual records, aliases and allergen mappings. Open Allergens to manage groups and see linked ingredients. Check the source evidence before confirming a change. Adding a mapping to a neutral ingredient makes it an allergen source. Existing ingredient names, slugs, E-numbers and group codes stay fixed. Use Change history to inspect old and new values.

The dashboard reads the current catalog through the protected /api/v1/admin/kb routes. A stale catalog requires refreshing before saving. The setup uses the existing database audit triggers. No additional database migration is needed.
