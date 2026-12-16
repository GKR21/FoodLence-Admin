# FoodLence Admin

Use Node 24 and run `npm ci` followed by `npm run dev`. Vite proxies /api to the local FastAPI server on port 8000. Sign in with an active ADMIN account.

For Vercel, import this repository using Vite, run `npm run build` and publish `dist`. The production build reads the public Railway origin from .env.production. Set VITE_API_ORIGIN in Vercel to override it. Never put secrets in client variables. Add the exact deployed dashboard HTTPS origin to the existing BACKEND_CORS_ORIGINS JSON array on Railway. Deploy the backend admin routes before signing in.

The user directory is read-only. The benchmark.json file holds aggregate results from the backend v0.4.0 final_evaluation_report.json. Update this snapshot when releasing a new evaluated model. Its contents are public in the client bundle. No approval step is involved in mobile scans.
Create a separate staff account in the backend with `python -m app.create_admin`. Mobile credentials cannot sign in here. Administrators sign in again when the access token expires.
