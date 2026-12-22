export const MODE_RUBRICS = {
  interview: [
    { key: 'technical_knowledge', label: 'Technical Knowledge', weight: 0.25 },
    { key: 'answer_relevance', label: 'Answer Relevance', weight: 0.25 },
    { key: 'communication', label: 'Communication', weight: 0.20 },
    { key: 'problem_solving', label: 'Problem-Solving', weight: 0.15 },
    { key: 'answer_structure', label: 'Answer Structure', weight: 0.15 },
  ],
  presentation: [
    { key: 'topic_understanding', label: 'Topic Understanding', weight: 0.20 },
    { key: 'content_coverage', label: 'Content Coverage', weight: 0.25 },
    { key: 'explanation_quality', label: 'Explanation Quality', weight: 0.20 },
    { key: 'presentation_structure', label: 'Presentation Structure', weight: 0.15 },
    { key: 'qa_performance', label: 'Q&A Performance', weight: 0.20 },
  ],
  viva: [
    { key: 'subject_knowledge', label: 'Subject Knowledge', weight: 0.30 },
    { key: 'accuracy', label: 'Accuracy', weight: 0.25 },
    { key: 'conceptual_understanding', label: 'Conceptual Understanding', weight: 0.25 },
    { key: 'answer_relevance', label: 'Answer Relevance', weight: 0.20 },
  ],
  group_discussion: [
    { key: 'reasoning', label: 'Reasoning', weight: 0.30 },
    { key: 'relevant_participation', label: 'Relevant Participation', weight: 0.25 },
    { key: 'clarity', label: 'Clarity', weight: 0.25 },
    { key: 'listening_and_response', label: 'Listening and Response Quality', weight: 0.20 },
  ],
  communication: [
    { key: 'grammar', label: 'Grammar', weight: 0.25 },
    { key: 'vocabulary', label: 'Vocabulary', weight: 0.20 },
    { key: 'sentence_structure', label: 'Sentence Structure', weight: 0.20 },
    { key: 'fluency', label: 'Fluency', weight: 0.20 },
    { key: 'pronunciation', label: 'Pronunciation (Where Supported)', weight: 0.15 },
  ],
};

export const MODE_LABELS = {
  interview: 'AI Interview Practice',
  presentation: 'Seminar & Presentation',
  viva: 'AI Viva Practice',
  group_discussion: 'Group Discussion',
  communication: 'Communication Practice',
};
