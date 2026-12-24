# Database Design — PrepMate AI (MongoDB / Mongoose)

## Collections & Schemas

### 1. `users` (`User`)
- `name`: String (2–80 chars, required)
- `email`: String (unique, lowercase, indexed)
- `passwordHash`: String (`select: false`, Bcrypt cost 12)
- `role`: `'student' | 'job_seeker' | 'professional'`
- `targetRole`: String
- `preferredDifficulty`: `'beginner' | 'intermediate' | 'advanced'`

### 2. `resources` (`Resource`)
- `userId`: ObjectId (ref `User`, indexed)
- `title`: String (required)
- `type`: `'resume' | 'job_description' | 'presentation' | 'syllabus' | 'study_material' | 'other'`
- `originalFileName`, `mimeType`, `fileSize`
- `extractedText`: String (up to 120k chars)
- `chunks`: `[{ index, text, keywords[] }]` (650-char overlapping RAG chunks)
- `slides`: `[{ slideNumber, title, content }]` (parsed for `presentation` resources)
- **Indexes**: `{ userId: 1, createdAt: -1 }`

### 3. `practicesessions` (`PracticeSession`)
- `userId`: ObjectId (ref `User`, indexed)
- `mode`: `'interview' | 'presentation' | 'viva' | 'group_discussion' | 'communication'`
- `title`, `topic`, `difficulty`, `interactionMode` (`'text' | 'voice' | 'mixed'`)
- `resourceIds`: `[ObjectId]` (ref `Resource`)
- `status`: `'active' | 'completed' | 'evaluated'`
- `config`: `{ interviewType, targetRole, currentSlide, totalSlides, gdParticipants[] }`
- `messages`: `[{ sender, speakerName, content, inputType, voiceMetrics, slideNumber, timestamp }]`
- `startedAt`, `endedAt`, `durationSeconds`, `evaluationId`
- **Indexes**: `{ userId: 1, mode: 1, createdAt: -1 }`, text index on `{ title: 'text', topic: 'text' }`

### 4. `evaluations` (`Evaluation`)
- `userId`: ObjectId (ref `User`, indexed)
- `sessionId`: ObjectId (ref `PracticeSession`, unique, indexed)
- `mode`: Practice mode enum
- `overallScore`: Number (0–100) or `null` when `insufficientData: true`
- `insufficientData`: Boolean
- `scoringMethod`: `'hybrid_gemini_rubric' | 'deterministic_rubric'`
- `criteriaScores`: `[{ key, label, score, weight, objectiveEvidence, aiRationale }]`
- `objectiveMetrics`: `{ totalUserTurns, totalAiQuestions, totalWords, avgWordsPerTurn, avgRelevanceRatio, structureSignalsCount, resourceConceptCoverage, pronunciationSupported, avgSpeechWpm, avgSpeechConfidence, voiceMetricsNote }`
- `subjectiveFeedback`: `{ summary, strengths[], weaknesses[], detailedCritique, improvementTips[], disclaimer }`
- `questionBreakdown`: `[{ question, answerExcerpt, relevanceScore, accuracySignal, feedback }]`
- **Indexes**: `{ userId: 1, mode: 1, evaluatedAt: -1 }`

### 5. `learningplans` (`LearningPlan`)
- `userId`: ObjectId (ref `User`, indexed)
- `generatedFromEvaluationIds`: `[ObjectId]`
- `knowledgeGaps`: `[{ mode, criterion, criterionLabel, currentAvgScore, targetScore, severity, description }]`
- `recommendedTopics`: `[{ title, mode, priority, reason, relatedResourceIds[] }]`
- `suggestedResources`: `[{ title, type, description, urlOrRef, isUserResource }]`
- `practicePlan`: `[{ stepNumber, title, mode, difficulty, targetDurationMin, goal, status, completedAt }]`
- `baselineScore`, `currentScore`, `improvementDelta`
- **Indexes**: `{ userId: 1, createdAt: -1 }`
