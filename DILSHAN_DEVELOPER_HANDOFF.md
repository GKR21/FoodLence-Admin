# Dilshan Developer Handoff — FoodLence Admin Dashboard

**Owner:** Dilshan (`dilshandevxx`)  
**Repository:** `FoodLence-Admin`  
**Purpose:** Complete and harden the administrator web dashboard that supports the FoodLence mobile app and backend. This is an implementation handoff, not permission to change production data or to make mobile scans wait for an administrator.

## Product behavior and boundaries

- A mobile user scans a food label and receives the result immediately from the backend. Admin review must never sit in this request path or delay a scan.
- The dashboard is for authorized staff to manage accounts, inspect scan/model outcomes, review user-submitted prediction feedback, and inspect the knowledge base/model health.
- The backend remains the authority for authentication, authorization, safety decisions, database writes, model inference, and audit events. Do not recreate these decisions in browser code.
- Do not show a prediction as ground truth simply because the model produced it. Keep predicted labels, user-submitted corrections, and verified knowledge-base data clearly distinguished.
- Do not add credentials, tokens, private keys, or production database URLs to source control. Do not expose secret values in logs or error messages.
- Do not run migrations against production or change production data without an explicit approved deployment plan.

## Current repository and starting point

The admin repository already has a Vite/React dashboard and pages/navigation for overview, users, scans, predictions, feedback, knowledge base, and model quality. Before coding, inspect the current branch, README, `package.json`, `src/`, API client/configuration, and the latest backend API contract. Reuse the existing design system and routes instead of creating a second dashboard shell.

Local development:

1. Install the supported Node.js LTS release.
2. Run `npm install` from the admin repository.
3. Copy `.env.example` to `.env.local` if the repository provides the example and set the backend base URL, for example `VITE_API_BASE_URL=http://localhost:8000` (use the actual config key already implemented).
4. Start the backend and its database separately; apply only the local migrations required by the backend.
5. Run `npm run dev` and sign in with an administrator account created through the project's documented admin setup. Do not hardcode a default admin credential.
6. Run the repository's lint, type-check, and build commands before opening a PR.

If the local environment lacks a backend or admin credentials, build against the documented API contract and report the blocker. Do not replace API calls with fake production behavior.

## Phase 05 — Prediction feedback review workflow

The backend has begun adding prediction-feedback support (including migration/API work). First inspect the actual backend endpoints and schemas available on the integration branch; treat those as authoritative and coordinate any missing contract with the backend owner before assuming field names.

### Required dashboard behavior

- Build a feedback queue with server-side pagination and filters for status, date range, predicted class, and confidence range where the API supports them.
- Each row/detail view should clearly show the scan/feedback identifier, submitted correction, model prediction, model version, confidence, timestamp, and review state. Show only the minimum user/product information needed for review; avoid exposing raw OCR or account PII in list views unless required and authorized.
- Provide distinct states such as pending, accepted, rejected, and needs clarification only where the backend supports them. Do not silently treat a user correction as verified truth.
- Allow an authorized reviewer to accept or reject feedback with a required reason/comment when appropriate. If an accepted correction requires a canonical ingredient, select it from backend-provided taxonomy/knowledge-base records; never invent a slug or update canonical taxonomy from a free-text field.
- Show loading, empty, permission-denied, validation, stale-record, and server-error states. Prevent double submission and make the final status visible after a successful save.
- If two reviewers can act on the same record, handle stale/conflicting updates safely (refresh and explain the conflict; do not overwrite unseen changes).
- Record reviewer identity and action through the backend audit mechanism. The browser must not fabricate audit records.

### API contract coordination

Confirm the available backend routes, request/response schemas, pagination format, authorization scope, and audit behavior. If a required operation is missing, write a concise API gap proposal for the backend owner rather than adding a frontend-only workaround. Keep API types centralized and use the existing API client/error handling.

### Acceptance checks

- A reviewer can filter, open, and process a feedback item end to end against the real API.
- The UI distinguishes model prediction from user feedback and from an accepted review decision.
- Invalid input, unauthorized access, network errors, and stale records are handled visibly.
- Actions persist after reload, and reviewer attribution comes from the authenticated backend context.
- No mobile scan flow is blocked by this review workflow.

## Phase 06 — Admin operational views and trustworthy reporting

Complete the dashboard modules that are present but incomplete, using real authorized backend endpoints:

- **Overview:** show useful totals and recent activity with clear time ranges and loading/error states. Label the source and period for each metric.
- **Users:** provide safe search/filtering and account status/role visibility. Only implement account actions the backend explicitly supports; require confirmation for consequential actions and show the result.
- **Scans and predictions:** searchable, paginated history with scan time, processing mode, model version, match state, and confidence where available. Make clear that predictions are automated and can be wrong.
- **Knowledge base:** browse/search canonical ingredients, aliases, allergens, and additive metadata. Keep edits read-only unless a separately authorized backend workflow exists. Do not permit UI edits to bypass taxonomy governance.
- **Model quality:** report only metrics returned by a defined backend/reporting source. Include evaluation dataset/split, model version, metric definition, and last-updated time. Never calculate “accuracy” from unreviewed user feedback or label inferred data as ground truth.
- **Operational health:** show backend/model/database health only through safe health/metrics endpoints. Do not surface environment variables, stack traces, SQL, or sensitive infrastructure details.

For exports, use server-side authorization, limit fields and date range, and mitigate spreadsheet formula injection for values beginning with `=`, `+`, `-`, or `@`. Do not download unrestricted user or raw OCR data by default.

### Acceptance checks

- All dashboard data comes from documented API responses; no seeded/mock values appear as live metrics.
- Tables support pagination and usable empty/loading/error states.
- Sensitive actions are permission checked by the API and confirmed in the UI.
- Reports identify their model version and evaluation basis; unknown values display as unavailable, not zero.
- CSV export, if implemented, is scoped, authorized, and safe to open in spreadsheet software.

## Phase 07 — Security, accessibility, and release readiness

- Use the existing authentication flow and protect every admin route. Handle expired sessions by returning to sign-in without leaking tokens or redirecting to an unsafe URL.
- Do not rely on hidden buttons or frontend role checks as authorization; the backend must enforce permissions.
- Keep API base URLs in environment configuration. Validate production configuration and do not ship localhost URLs in the production bundle.
- Use accessible labels, keyboard navigation, visible focus, semantic tables/forms, and readable contrast. Verify common desktop and tablet layouts.
- Avoid rendering raw server-provided HTML. Escape user text and show safe error summaries.
- Add or update tests for API client behavior, protected routes, feedback review states, pagination/filtering, and failure cases using the repo's existing test stack.
- Run lint, tests, and production build. Fix newly introduced failures and include command results in the PR.
- Verify the deployed dashboard can reach the deployed backend over HTTPS with the correct CORS origin. Keep credentials in the hosting provider's secret/configuration UI, never in Git.

## Suggested PR sequence

1. **PR 1 — Feedback workflow:** confirm API contract, finish the queue/detail/review actions, and test the end-to-end flow.
2. **PR 2 — Operational modules:** finish overview, users, scans/predictions, knowledge, and model-quality views against real endpoints; document any backend gaps.
3. **PR 3 — Release readiness:** security/accessibility fixes, tests, export safeguards if applicable, production configuration, and deployment handover.

Keep each PR focused. Do not combine unrelated backend schema changes with dashboard UI work. If backend changes are required, provide the exact route/schema gap and coordinate a separate reviewed change.

## Definition of done

For each PR, provide:

- What changed and which dashboard modules are complete.
- API routes and response fields used, including any agreed backend gaps.
- Test, lint, and build commands with actual pass/fail results.
- Screenshots or a short recording of the completed flow using non-sensitive test data.
- Any remaining limitations, permissions needed, or deployment configuration.

The overall dashboard handoff is complete when the feedback review flow works against the real backend, operational modules display sourced and correctly qualified data, admin access is enforced by the backend, automated checks pass, and a deployment guide explains environment variables and the HTTPS backend connection.
