import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSession, computeObjectiveMetrics } from '../src/ai/evaluationEngine.js';
import { MODE_RUBRICS } from '../src/ai/rubrics.js';

describe('AI Evaluation Engine', () => {
  it('refuses to generate arbitrary scores when user response data is insufficient', async () => {
    const emptySession = {
      mode: 'interview',
      title: 'Empty Interview',
      topic: 'Node.js',
      messages: [
        { sender: 'ai', content: 'Tell me about event loop in Node.js.' },
        { sender: 'user', content: 'ok', inputType: 'text' },
      ],
    };

    const result = await evaluateSession(emptySession, []);
    assert.equal(result.insufficientData, true);
    assert.equal(result.overallScore, null);
    assert.ok(result.subjectiveFeedback.detailedCritique.includes('insufficient') || result.subjectiveFeedback.summary.includes('insufficient'));
  });

  it('evaluates all 5 practice modes with mode-specific criteria and separates objective vs subjective feedback', async () => {
    for (const mode of Object.keys(MODE_RUBRICS)) {
      const session = {
        mode,
        title: `${mode} test session`,
        topic: 'Distributed Caching and API Design',
        messages: [
          {
            sender: 'ai',
            content: 'Explain distributed caching strategies, cache invalidation, and trade-offs.',
          },
          {
            sender: 'user',
            content:
              'First, distributed caching improves API latency by storing hot data in memory. For example, write-through caching keeps consistency high, whereas cache-aside reduces unnecessary writes. Therefore, choosing TTL and explicit invalidation depends on consistency requirements.',
            inputType: 'voice',
            voiceMetrics: { durationSec: 18, wordCount: 38, wpm: 126, confidence: 0.91 },
          },
        ],
      };

      const result = await evaluateSession(session, []);
      assert.equal(result.insufficientData, false);
      assert.equal(typeof result.overallScore, 'number');
      assert.ok(result.overallScore >= 0 && result.overallScore <= 100);

      // Verify exact mode rubric criteria
      const expectedKeys = MODE_RUBRICS[mode].map((c) => c.key);
      const actualKeys = result.criteriaScores.map((c) => c.key);
      assert.deepEqual(actualKeys, expectedKeys);

      // Verify objective metrics & non-diagnostic voice disclaimer
      assert.equal(result.objectiveMetrics.totalUserTurns, 1);
      assert.equal(result.objectiveMetrics.pronunciationSupported, true);
      assert.equal(result.objectiveMetrics.avgSpeechWpm, 126);
      assert.ok(result.objectiveMetrics.voiceMetricsNote.toLowerCase().includes('never psychological'));

      // Verify subjective feedback structure
      assert.ok(typeof result.subjectiveFeedback.summary === 'string');
      assert.ok(Array.isArray(result.subjectiveFeedback.strengths));
      assert.ok(Array.isArray(result.subjectiveFeedback.improvementTips));
    }
  });

  it('computes resource concept coverage when study materials are attached', () => {
    const session = {
      mode: 'viva',
      title: 'OS Viva',
      topic: 'Virtual Memory',
      messages: [
        { sender: 'ai', content: 'Explain paging and TLB.' },
        {
          sender: 'user',
          content:
            'Paging divides memory into fixed-size frames and pages, while the TLB caches page table translations to avoid extra memory lookups.',
          inputType: 'text',
        },
      ],
    };

    const resources = [
      {
        title: 'OS Notes',
        extractedText: 'Virtual memory uses paging, frames, page table, and TLB translation lookaside buffer.',
      },
    ];

    const { objectiveMetrics } = computeObjectiveMetrics(session, resources);
    assert.ok(objectiveMetrics.resourceConceptCoverage > 0);
    assert.equal(objectiveMetrics.pronunciationSupported, false);
    assert.equal(objectiveMetrics.avgSpeechWpm, null);
  });
});
