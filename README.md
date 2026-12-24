# PrepMate AI

### AI-Powered Practice, Evaluation & Personalized Learning Platform (MERN Stack)

**PrepMate AI** is a full-stack MERN + Generative AI platform where students, job seekers, and professionals practice real-world scenarios—**Interviews, Presentations, Vivas, Group Discussions, and Communication**—using text or voice, receive **evidence-grounded AI evaluations**, track **performance analytics**, and follow **personalized learning plans**.

> **Status:** Complete & Integrated (Parts 1–4 Implemented)

---

## Screenshots

### Performance Analytics Dashboard
![Performance Analytics Dashboard](docs/screenshots/analytics-dashboard.png)

### Evaluation Report (Objective Metrics vs. Subjective AI Feedback)
![Evaluation Report](docs/screenshots/evaluation-report.png)

### Personalized Learning Plan
![Personalized Learning Plan](docs/screenshots/learning-plan.png)

### Practice History (Search & Filter)
![Practice History](docs/screenshots/practice-history.png)

### Start Practice Session (5 Modes + RAG Materials)
![Start Practice Session](docs/screenshots/practice-setup.png)

### Interactive Practice Session Transcript (Text & Voice)
![Interactive Practice Session](docs/screenshots/practice-session.png)

---

## Core Features

1. **5 Interactive Practice Modes (Text & Voice)**
   - **AI Interview Practice**: Resume & JD-aware HR/Technical mock interviews with dynamic follow-up questions.
   - **Seminar & Presentation Practice**: Slide-by-slide presentation rehearsal with audience/faculty Q&A.
   - **AI Viva Practice**: Syllabus-grounded conceptual questioning with adaptive difficulty.
   - **Group Discussion**: Multi-perspective AI panel (*Aarav* & *Meera*) debating topics with you.
   - **Communication Practice**: English fluency, grammar, vocabulary, and structured speaking practice (Web Speech API voice-to-text & text-to-speech).

2. **AI Evaluation Engine (Objective + Subjective)**
   - Mode-specific weighted rubrics for all 5 practice modes.
   - Strict separation between **Objective Metrics** (turns, word depth, prompt relevance ratio, structure markers, resource concept coverage, speech WPM/confidence where supported) and **Subjective AI Feedback** (summary, strengths, weaknesses, detailed critique, improvement tips).
   - **No arbitrary scores**: Sessions with insufficient user responses (< 10 words) are marked `insufficientData: true` with `overallScore: null`.
   - **Non-diagnostic voice policy**: Speech metrics reflect transcription clarity and pacing only, never psychological or personality traits.

3. **Performance Analytics & Visual Reports**
   - Overall average score, latest score trend delta, module-wise breakdown, criterion averages, strengths/weaknesses, and progress-over-time charts (`Recharts`).

4. **Personalized Learning Recommendations**
   - Identifies knowledge gaps by mode & criterion, recommends focus topics and resources (including user-uploaded materials), generates interactive step-by-step practice plans, and tracks score improvement.

5. **Practice History**
   - Search and filter sessions by keyword, mode, status, date range, and minimum/maximum score, with full Q&A transcripts and evaluation reports.

6. **Security & Production Readiness**
   - JWT authentication, Bcrypt password hashing, strict `userId` resource isolation, Helmet security headers, CORS allowlisting, NoSQL operator sanitization, Zod request validation, and tiered `express-rate-limit` quotas.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS v4, React Router, Recharts, Axios, Socket.io Client |
| Backend | Node.js 22 (ESM), Express.js, Socket.io, Zod, Helmet, Express Rate Limit |
| Database | MongoDB, Mongoose |
| AI & Document Parsing | Google Gemini API (`@google/generative-ai`), `pdf-parse`, `mammoth`, custom RAG chunker |
| Deployment | Docker, Docker Compose, Nginx |

---

## Repository Structure

```text
PrepmateAi/
├── backend/
│   ├── src/
│   │   ├── ai/             # Gemini client, RAG chunker, rubrics, conversation & evaluation engines
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── controllers/    # Auth, Resources, Sessions, Evaluations, Analytics, Recommendations
│   │   ├── middleware/     # JWT auth, rate limiters, Zod validation, sanitization, error handler
│   │   ├── models/         # User, Resource, PracticeSession, Evaluation, LearningPlan
│   │   ├── routes/         # REST API route definitions
│   │   ├── services/       # Analytics aggregation & personalized learning recommendation services
│   │   ├── sockets/        # Real-time Socket.io practice handlers
│   │   ├── utils/          # Standardized API response & error helpers
│   │   ├── app.js          # Express app factory (testable without DB side effects)
│   │   └── server.js       # HTTP + Socket.io server entrypoint
│   ├── tests/              # Node test runner unit & Supertest API security tests
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Layout & standardized loading/error/empty states
│   │   ├── context/        # AuthContext
│   │   ├── hooks/          # useVoiceInteraction (Web Speech API)
│   │   ├── pages/          # Dashboard, Practice Setup, Live Session, Evaluation, Plan, History, Resources
│   │   └── services/       # Axios API client
│   ├── .env.example
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docs/
│   ├── architecture.md
│   ├── database-design.md
│   ├── api-documentation.md
│   └── deployment-guide.md
└── docker-compose.yml
```

---

## Quick Start (Local Development)

1. **Backend**
   ```bash
   cd backend
   cp .env.example .env
   # Set MONGO_URI, JWT_SECRET, and optionally GEMINI_API_KEY
   npm install
   npm run dev
   ```
2. **Frontend**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
3. **Run Tests & Build**
   ```bash
   cd backend && npm test
   cd frontend && npm run build
   ```

---

## Documentation

- [Architecture Documentation](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [API Documentation](docs/api-documentation.md)
- [Installation & Deployment Guide](docs/deployment-guide.md)
