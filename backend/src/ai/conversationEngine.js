import { generateWithGemini } from './geminiClient.js';
import { retrieveRelevantChunks } from './ragEngine.js';

function buildModeSystemInstruction(session, contextSnippets) {
  const contextBlock =
    contextSnippets.length > 0
      ? `\n\nUser-provided reference materials:\n${contextSnippets
          .map((c, i) => `[${i + 1}] (${c.resourceTitle} - ${c.resourceType}): ${c.text}`)
          .join('\n')}`
      : '';

  const base = `You are PrepMate AI, an intelligent, encouraging, and rigorous practice partner.
Mode: ${session.mode}
Topic: ${session.topic || session.title}
Difficulty: ${session.difficulty}
Keep responses concise (2-5 sentences), realistic, and end with a clear question or prompt for the user unless concluding.${contextBlock}`;

  switch (session.mode) {
    case 'interview':
      return `${base}\nRole: ${session.config?.targetRole || 'Software Engineer'} (${session.config?.interviewType || 'mixed'} interview). Ask one targeted interview question or follow-up at a time based on the candidate's last answer and resume/JD.`;
    case 'presentation':
      return `${base}\nRole: Attentive seminar audience & faculty reviewer. Current slide: ${session.config?.currentSlide || 1} of ${session.config?.totalSlides || 1}. Comment briefly on the user's explanation of the slide and ask a pertinent audience/Q&A question.`;
    case 'viva':
      return `${base}\nRole: Academic Viva Examiner. Test conceptual understanding, definitions, edge cases, and practical application. Adapt difficulty based on the student's previous response.`;
    case 'group_discussion':
      return `${base}\nRole: Moderator + two AI participants (Aarav - analytical, Meera - practical). Present brief contrasting or building viewpoints referencing what the user just said, then invite the user's next argument.`;
    case 'communication':
      return `${base}\nRole: Supportive English Communication Coach. Engage naturally in the scenario, gently model natural phrasing if needed, and ask an engaging follow-up question.`;
    default:
      return base;
  }
}

function deterministicReply(session, userMessage, contextSnippets) {
  const snippetHint = contextSnippets[0]
    ? ` Drawing from "${contextSnippets[0].resourceTitle}", `
    : ' ';

  if (!userMessage) {
    switch (session.mode) {
      case 'interview':
        return `Welcome to your ${session.config?.interviewType || 'mixed'} interview for ${session.config?.targetRole || 'this role'}.${snippetHint}To begin, could you walk me through a challenging project or problem you solved recently and explain the trade-offs you made?`;
      case 'presentation':
        return `Welcome to your Seminar & Presentation practice on "${session.topic || session.title}". Please present Slide ${session.config?.currentSlide || 1} in your own words, and I will ask follow-up questions like an audience reviewer.`;
      case 'viva':
        return `Welcome to your ${session.difficulty} Viva session on "${session.topic || session.title}".${snippetHint}Let's start with fundamentals: how would you define the core concept of this topic and explain why it matters in practice?`;
      case 'group_discussion':
        return `Welcome to the Group Discussion on "${session.topic || session.title}".\nAarav: "I believe structured frameworks and measurable outcomes should lead this discussion."\nMeera: "While structure helps, real-world adoption and human impact matter just as much."\nWhat is your opening perspective?`;
      case 'communication':
        return `Welcome to Communication Practice! Today's scenario is "${session.topic || session.title}". Tell me about your thoughts or experience with this topic in 3–4 clear sentences.`;
      default:
        return `Let's begin your practice session on "${session.topic || session.title}". Please share your opening response.`;
    }
  }

  const wordCount = userMessage.trim().split(/\s+/).length;
  const followUpPrefix =
    wordCount < 12
      ? 'Thank you for that brief point. Could you elaborate further with a concrete example or reasoning?'
      : 'Good explanation—you covered key points clearly.';

  switch (session.mode) {
    case 'interview':
      return `${followUpPrefix} How would your approach change if the scale or constraints doubled, and how would you validate correctness?`;
    case 'presentation':
      return `${followUpPrefix} As an audience member, what is the biggest limitation or assumption in this part of your presentation?`;
    case 'viva':
      return `${followUpPrefix} Can you contrast that concept with an alternative approach and explain a common pitfall?`;
    case 'group_discussion':
      return `Aarav: "That raises an important trade-off, though we should also weigh long-term scalability."\nMeera: "Agreed—building on your point, how would you address potential edge cases?"\nHow would you respond to Aarav and Meera?`;
    case 'communication':
      return `${followUpPrefix} Try expanding on that using a transition like "Furthermore" or "On the other hand" — what would you say next?`;
    default:
      return `${followUpPrefix} Please continue with your next point.`;
  }
}

export async function generateOpeningPrompt(session, resources = []) {
  const contextSnippets = retrieveRelevantChunks(resources, session.topic || session.title, 3);
  const systemInstruction = buildModeSystemInstruction(session, contextSnippets);
  const prompt = `Start the ${session.mode} practice session on "${session.topic || session.title}". Greet the user briefly and ask the first question or prompt.`;

  const aiText = await generateWithGemini({ systemInstruction, prompt, temperature: 0.6 });
  return aiText || deterministicReply(session, '', contextSnippets);
}

export async function generateFollowUpReply(session, userMessage, resources = []) {
  const contextSnippets = retrieveRelevantChunks(resources, `${session.topic} ${userMessage}`, 4);
  const systemInstruction = buildModeSystemInstruction(session, contextSnippets);

  const recentHistory = (session.messages || [])
    .slice(-8)
    .map((m) => `${m.sender === 'user' ? 'User' : m.speakerName || 'AI'}: ${m.content}`)
    .join('\n');

  const prompt = `Recent conversation:\n${recentHistory}\n\nLatest User message:\n${userMessage}\n\nRespond naturally in character and ask the next relevant follow-up.`;

  const aiText = await generateWithGemini({ systemInstruction, prompt, temperature: 0.6 });
  return aiText || deterministicReply(session, userMessage, contextSnippets);
}
