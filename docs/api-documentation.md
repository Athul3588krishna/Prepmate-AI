# API Documentation — PrepMate AI

Base URL: `/api`

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Human-readable message",
  "data": {},
  "meta": {}
}
```
Error responses:
```json
{
  "success": false,
  "message": "Error description",
  "error": {
    "code": "ERROR_CODE",
    "details": []
  }
}
```

## Health
- `GET /api/health` — Public health check returning service status and `geminiConfigured` flag.

## Authentication (`/api/auth`)
Rate-limited (`25` req / 15 min on register/login).
- `POST /api/auth/register` — `{ name, email, password (min 8), role?, targetRole?, preferredDifficulty? }` -> `201` `{ token, user }`
- `POST /api/auth/login` — `{ email, password }` -> `200` `{ token, user }`
- `GET /api/auth/me` *(Protected)* — Returns authenticated user profile.
- `PATCH /api/auth/me` *(Protected)* — Updates profile fields.

## Resources (`/api/resources`, *Protected*)
- `GET /api/resources?type=...` — Lists user's uploaded resources.
- `POST /api/resources` — `multipart/form-data` (`file`: PDF/DOCX/TXT/MD, `title`, `type`) OR JSON `{ title, type, textContent }`.
- `GET /api/resources/:id` — Returns full resource including slides/chunks (owner only).
- `DELETE /api/resources/:id` — Deletes resource (owner only).

## Practice Sessions & History (`/api/sessions`, *Protected*)
- `GET /api/sessions` — Practice history with search & filters:
  - Query params: `q`, `mode`, `status`, `from`, `to`, `minScore`, `maxScore`, `page`, `limit`.
- `POST /api/sessions` *(AI Rate Limited)* — `{ mode, title, topic?, difficulty?, interactionMode?, resourceIds?, config? }` -> `201` `{ session }`.
- `GET /api/sessions/:id` — Full session transcript, attached resources, and evaluation.
- `POST /api/sessions/:id/messages` *(AI Rate Limited)* — `{ content, inputType?, slideNumber?, voiceMetrics? }` -> `{ userMessage, aiMessage, config }`.
- `POST /api/sessions/:id/evaluate` *(AI Rate Limited)* — Completes session and runs the AI Evaluation Engine -> `{ session, evaluation }`.

## Evaluations (`/api/evaluations`, *Protected*)
- `GET /api/evaluations?mode=...` — Lists recent evaluation reports.
- `GET /api/evaluations/session/:sessionId` — Returns the evaluation report for a session.

## Performance Analytics (`/api/analytics`, *Protected*)
- `GET /api/analytics?mode=...` — Returns `overview`, `criterionAverages`, `strengths`, `weaknesses`, `progressOverTime`, and `moduleBreakdown`.

## Personalized Recommendations (`/api/recommendations`, *Protected*)
- `GET /api/recommendations` — Returns latest `LearningPlan` (auto-generates if none exists).
- `POST /api/recommendations/generate` *(AI Rate Limited)* — Recomputes knowledge gaps, recommended topics, resources, and practice plan.
- `PATCH /api/recommendations/:planId/steps/:stepId` — `{ status: "pending" | "in_progress" | "completed" }`.
