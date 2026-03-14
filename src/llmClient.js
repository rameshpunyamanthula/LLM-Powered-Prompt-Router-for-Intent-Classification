import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const API_KEY = process.env.LLM_API_KEY;
const BASE_URL = process.env.LLM_BASE_URL;
const MODEL = process.env.LLM_MODEL || 'gpt-4.1-mini';
const MOCK_LLM = process.env.MOCK_LLM === 'true';

if (!API_KEY && !MOCK_LLM) {
  console.warn('Warning: LLM_API_KEY is not set and MOCK_LLM is false. LLM calls will fail.');
}

export async function callLLM(messages) {
  if (MOCK_LLM) {
    return mockLLM(messages);
  }

  try {
    const response = await axios.post(
      BASE_URL,
      { model: MODEL, messages },
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const choice = response.data?.choices?.[0];
    const content = choice?.message?.content || '';
    return content;
  } catch (error) {
    console.error('LLM API call failed:', error.message);
    return '';
  }
}

function mockLLM(messages) {
  const fullText = messages.map(m => m.content).join(' ').toLowerCase();

  const isClassifier = fullText.includes("your task is to classify the user's intent");

  if (isClassifier) {
    if (fullText.includes('python') || fullText.includes('sql') || fullText.includes('bug')) {
      return JSON.stringify({ intent: 'code', confidence: 0.95 });
    }
    if (fullText.includes('average') || fullText.includes('numbers') || fullText.includes('pivot table')) {
      return JSON.stringify({ intent: 'data', confidence: 0.9 });
    }
    if (fullText.includes('paragraph') || fullText.includes('rewrite') || fullText.includes('sentence') || fullText.includes('writing')) {
      return JSON.stringify({ intent: 'writing', confidence: 0.9 });
    }
    if (fullText.includes('interview') || fullText.includes('career') || fullText.includes('resume') || fullText.includes('cover letter')) {
      return JSON.stringify({ intent: 'career', confidence: 0.9 });
    }
    return JSON.stringify({ intent: 'unclear', confidence: 0.4 });
  }

  if (fullText.includes('code')) {
    return 'Mock code expert: Here is how I would approach this coding problem in simple steps.';
  }
  if (fullText.includes('data')) {
    return 'Mock data analyst: The data likely has a central trend and maybe some outliers.';
  }
  if (fullText.includes('paragraph') || fullText.includes('sentence') || fullText.includes('writing')) {
    return 'Mock writing coach: Your writing could be more concise; try removing redundant phrases.';
  }
  if (fullText.includes('interview') || fullText.includes('career') || fullText.includes('resume') || fullText.includes('cover letter')) {
    return 'Mock career advisor: Practice behavioral questions and tailor your resume to the role.';
  }

  return 'Mock assistant: Please clarify if this is about code, data, writing, or career.';
}
