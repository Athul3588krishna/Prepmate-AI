# System Architecture — PrepMate AI

## High-Level Overview

PrepMate AI follows a modular MERN Stack architecture with real-time WebSocket support, a Retrieval-Augmented Generation (RAG) document pipeline, and a hybrid AI Evaluation Engine.

```text
+-------------------------------------------------------------------+
|                        React.js Frontend                          |
|  Auth | Resources | Practice Room (Text/Voice) | Analytics | Plan |
+-------------------------------+-----------------------------------+
                                | HTTPS REST + Socket.io (JWT)
+-------------------------------v-----------------------------------+
|                    Express.js + Socket.io API                     |
|  Helmet | CORS | Rate Limiters | Sanitizer | JWT Protect | Zod    |
+-------+-----------------------+-----------------------+-----------+
        |                       |                       |
+-------v-------+       +-------v-------+       +-------v-----------+
|  MongoDB      |       |  RAG Engine   |       |  AI Engines       |
|  - Users      |       |  - PDF/DOCX   |       |  - Conversation   |
|  - Resources  |       |  - Chunks     |       |  - Evaluation     |
|  - Sessions   |       |  - Slides     |       |    (Objective +   |
|  - Evaluations|       |  - Keyword    |       |     Gemini JSON)  |
|  - Plans      |       |    Retrieval  |       |  - Recommendations|
+---------------+       +---------------+       +-------------------+
```

## Key Architectural Decisions

1. **Hybrid Evaluation Engine (`backend/src/ai/evaluationEngine.js`)**:
   - **Objective Metrics First**: Computes deterministic metrics (turn count, word count, prompt-answer keyword overlap, structural transition markers, resource concept coverage, and Web Speech API pacing/confidence when voice is used).
   - **Insufficient-Data Guard**: If a user submits `< 10` words or `0` turns, evaluation returns `insufficientData: true` and `overallScore: null` rather than fabricating a score.
   - **Bounded AI Scoring**: When `GEMINI_API_KEY` is configured, Gemini evaluates the transcript against mode-specific rubrics (`backend/src/ai/rubrics.js`), and scores are anchored within `±25` points of the objective baseline to prevent arbitrary score drift.
   - **Strict Separation**: `objectiveMetrics` and `subjectiveFeedback` are stored and rendered as distinct sections.

2. **Private Resource Isolation**:
   - Every query on `Resource`, `PracticeSession`, `Evaluation`, and `LearningPlan` filters by `userId: req.user._id`.
   - Attaching `resourceIds` to a new session verifies ownership of every resource ID before session creation.

3. **Graceful Degradation**:
   - If `GEMINI_API_KEY` is absent or an API call fails, `conversationEngine.js`, `evaluationEngine.js`, and `recommendationService.js` fall back to deterministic, rubric-grounded logic without crashing.
