import { CLASSIFIER_PROMPT, EXPERT_PROMPTS } from './prompts.js';
import { callLLM } from './llmClient.js';
import { logRouteEvent } from './logger.js';


const DEFAULT_INTENT = { intent: 'unclear', confidence: 0.0 };

export async function classify_intent(message) {
  const classifierMessages = [
    { role: 'system', content: CLASSIFIER_PROMPT },
    { role: 'user', content: message },
  ];

  const raw = await callLLM(classifierMessages);

  if (!raw || typeof raw !== 'string') {
    return DEFAULT_INTENT;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse classifier JSON:', e.message);
    console.error('Raw classifier output:', raw);
    return DEFAULT_INTENT;
  }

  if (
    !parsed ||
    typeof parsed.intent !== 'string' ||
    typeof parsed.confidence !== 'number'
  ) {
    return DEFAULT_INTENT;
  }

  return {
    intent: parsed.intent,
    confidence: parsed.confidence,
  };
}

export async function route_and_respond(message, intentResult) {
  const intentLabel = intentResult.intent;

  if (intentLabel === 'unclear') {
    return 'I am not sure what you need. Are you asking for help with coding, data analysis, writing, or career advice?';
  }

  const systemPrompt = EXPERT_PROMPTS[intentLabel];

  if (!systemPrompt) {
    return 'I could not find a suitable expert persona for your request. Please clarify if this is about code, data, writing, or career.';
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: message },
  ];

  const answer = await callLLM(messages);
  return answer || 'Sorry, I could not generate a response. Please try again.';
}

export async function handleMessage(message) {
  const intentResult = await classify_intent(message);

  
  const effectiveIntent =
    intentResult.confidence < 0.7
      ? { intent: 'unclear', confidence: intentResult.confidence }
      : intentResult;

  const finalResponse = await route_and_respond(message, effectiveIntent);

  logRouteEvent({
    intent: effectiveIntent.intent,
    confidence: effectiveIntent.confidence,
    user_message: message,
    final_response: finalResponse,
    timestamp: new Date().toISOString(),
  });

  return { intentResult: effectiveIntent, finalResponse };
}
