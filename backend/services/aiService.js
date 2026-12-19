import { GoogleGenAI } from '@google/genai';

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_MODELS = ['gemini-3.5-flash', 'gemini-3.6-flash'];
const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';
const DEFAULT_OPENROUTER_MODEL = 'openrouter/free';

// Central API Key resolution
const getAPIKey = () => {
  const key = process.env.GEMINI_API_KEY;
  return key && key.trim() !== '' ? key.trim() : null;
};

const getGroqKey = () => {
  const key = process.env.GROQ_API_KEY;
  return key && key.trim() !== '' ? key.trim() : null;
};

const getOpenRouterKey = () => {
  const key = process.env.OPENROUTER_API_KEY;
  return key && key.trim() !== '' ? key.trim() : null;
};

// Central Client Factory
const getAIClient = () => {
  const apiKey = getAPIKey();
  if (apiKey) {
    return new GoogleGenAI({ apiKey });
  }
  return null;
};

export const getActiveModelName = () => {
  if (getGroqKey()) return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  if (getOpenRouterKey()) return process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
  return process.env.GEMINI_MODEL?.trim() || PRIMARY_MODEL;
};

const generateOpenAICompatible = async ({ baseUrl, apiKey, model, prompt, messages, maxTokens, providerLabel, extraHeaders = {} }) => {
  const payloadMessages = Array.isArray(messages) && messages.length > 0
    ? messages
    : [{ role: 'user', content: prompt }];

  const body = {
    model,
    messages: payloadMessages,
    temperature: 0.6,
  };
  if (maxTokens) body.max_tokens = maxTokens;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = data?.error?.message || `HTTP ${res.status}`;
    const err = new Error(`${providerLabel} Error (${model}): ${errMsg}`);
    err.statusCode = res.status;
    throw err;
  }

  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error(`${providerLabel} returned an empty response.`);
  }
  return { result: { text }, modelName: model, provider: providerLabel };
};

/**
 * Centralized AI Content Generator
 * Uses Groq (GROQ_API_KEY) or OpenRouter (OPENROUTER_API_KEY) if configured,
 * otherwise uses Gemini (GEMINI_API_KEY).
 */
const generateContentStrict = async (input) => {
  const opts = typeof input === 'string' ? { prompt: input } : input;
  const { prompt, systemPrompt, messages, maxTokens } = opts;

  const groqKey = getGroqKey();
  if (groqKey) {
    const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
    return generateOpenAICompatible({
      baseUrl: 'https://api.groq.com/openai/v1',
      apiKey: groqKey,
      model,
      prompt,
      messages,
      maxTokens,
      providerLabel: 'Groq AI',
    });
  }

  const openRouterKey = getOpenRouterKey();
  if (openRouterKey) {
    const model = process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
    return generateOpenAICompatible({
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: openRouterKey,
      model,
      prompt,
      messages,
      maxTokens,
      providerLabel: 'OpenRouter AI',
      extraHeaders: { 'HTTP-Referer': process.env.CLIENT_URL || 'http://localhost:5173', 'X-Title': 'Learnova' },
    });
  }

  const apiKey = getAPIKey();
  const genAI = getAIClient();
  if (!genAI || !apiKey) {
    const configErr = new Error('No AI API key configured. Set GROQ_API_KEY, OPENROUTER_API_KEY, or GEMINI_API_KEY in backend/.env.');
    configErr.statusCode = 503;
    throw configErr;
  }

  const preferredModel = process.env.GEMINI_MODEL?.trim() || PRIMARY_MODEL;
  const candidateModels = [preferredModel, ...GEMINI_FALLBACK_MODELS.filter((m) => m !== preferredModel)];

  const geminiContents = Array.isArray(messages) && messages.length > 0
    ? messages
        .filter((m) => m.role !== 'system' && m.content)
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }))
    : prompt;

  const geminiConfig = {
    thinkingConfig: { thinkingLevel: 'minimal' },
  };
  if (systemPrompt) {
    geminiConfig.systemInstruction = systemPrompt;
  }
  if (maxTokens) {
    geminiConfig.maxOutputTokens = maxTokens;
  }

  let lastErr;
  for (const modelName of candidateModels) {
    try {
      const response = await genAI.models.generateContent({
        model: modelName,
        contents: geminiContents,
        config: geminiConfig,
      });
      return { result: response, modelName, provider: 'Gemini AI' };
    } catch (err) {
      lastErr = err;
      const rawMessage = err.message || err.toString();
      const isRetryable =
        err.status === 404 ||
        err.status === 429 ||
        err.status === 503 ||
        rawMessage.includes('NOT_FOUND') ||
        rawMessage.includes('no longer available') ||
        rawMessage.includes('high demand') ||
        rawMessage.includes('UNAVAILABLE');
      if (isRetryable) {
        console.warn(`⚠️ [Gemini AI] Model "${modelName}" unavailable/busy, trying fallback...`);
        continue;
      }
      break;
    }
  }

  const modelName = preferredModel;
  const rawMessage = lastErr?.message || lastErr?.toString() || 'Unknown Gemini error';
  console.error(`⚠️ [Gemini AI] Model "${modelName}" failed. HTTP Status/Error:`, rawMessage.substring(0, 240));

  let friendlyMessage = `Gemini AI Error with ${modelName}: ${rawMessage}`;
  let statusCode = lastErr?.status || 500;

  if (rawMessage.includes('free tier is not available for this project') || rawMessage.includes('PERMISSION_DENIED')) {
    statusCode = 403;
    friendlyMessage = 'Gemini API access denied for this project: free tier is unavailable. Enable billing, use a personal @gmail.com AI Studio key, or set GROQ_API_KEY in backend/.env.';
  } else if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('API key not valid')) {
    statusCode = 401;
    friendlyMessage = 'Invalid GEMINI_API_KEY in backend/.env. Please check or replace it.';
  }

  const wrappedErr = new Error(friendlyMessage);
  wrappedErr.statusCode = statusCode;
  throw wrappedErr;
};

/**
 * Safe Startup Diagnostics & Connectivity Test
 */
export const testGeminiConnection = async () => {
  const groqKey = getGroqKey();
  const openRouterKey = getOpenRouterKey();
  const apiKey = getAPIKey();
  const activeModel = getActiveModelName();

  console.log('🤖 AI Provider Environment Status:');
  console.log(`- Active provider: ${groqKey ? 'Groq' : openRouterKey ? 'OpenRouter' : 'Gemini'}`);
  console.log(`- API key configured: ${groqKey || openRouterKey || apiKey ? 'YES' : 'NO'}`);
  console.log(`- Preferred model: ${activeModel}`);

  if (!groqKey && !openRouterKey && !apiKey) {
    console.warn('⚠️  AI Notice: Set GROQ_API_KEY, OPENROUTER_API_KEY, or GEMINI_API_KEY in backend/.env');
    return { success: false, configured: false };
  }

  try {
    const { result, modelName, provider } = await generateContentStrict('Respond with only the single word "ONLINE" to confirm API connectivity.');
    const responseText = result.text.trim();
    console.log(`🎉 ✅ ${provider} Connected Successfully! Active Working Model: "${modelName}" | Status: "${responseText}"`);
    return { success: true, modelName, response: responseText };
  } catch (err) {
    console.error(`❌ AI Startup Test Failed: ${err.message}`);
    return { success: false, error: err.message };
  }
};

/**
 * 1. AI Tutor Handler (Direct, Hint, Hinglish, Summary modes)
 */
export const askAITutor = async ({ message, context = {}, mode = 'direct', history = [] }) => {
  let systemPrompt = `You are Learnova Study Tutor, a fast, helpful, and clear academic assistant.
Use the conversation history to understand follow-up requests (such as "explain this in Hindi", "give an example", or "simplify that").
Keep replies concise, well-structured, and fast to read.

Platform & Creator Info (use when asked who built/developed this website or what Learnova is):
- Website/Platform: Learnova — an online learning platform offering structured courses, interactive quizzes, AI Study Tools (Study Tutor, Quiz Generator, Study Planner, Note Summarizer), learning streak tracking, and verifiable course completion certificates.
- Developer/Creator: Awadh Patel, a B.Tech CSE (Computer Science & Engineering) student who designed and developed this full-stack platform.

Current Context:
- Course: ${context.courseTitle || 'General'}
- Module: ${context.moduleTitle || 'General'}
- Lesson: ${context.lessonTitle || 'General'}
- Current Topic: ${context.topic || 'Software Development & Science'}

Instruction Mode: ${mode}
`;

  if (mode === 'hint') {
    systemPrompt += `\nMode rule: DO NOT give the final solution right away! Provide 2-3 conceptual hints first. Encourage the student to think through the problem step-by-step.`;
  } else if (mode === 'hinglish') {
    systemPrompt += `\nMode rule: Explain in clear, natural Hinglish (mix of Hindi and English in Roman script). Use relatable everyday analogies.`;
  } else if (mode === 'summary') {
    systemPrompt += `\nMode rule: Keep the response ultra-concise, structured into bullet points and key takeaways.`;
  }

  const recentHistory = Array.isArray(history)
    ? history
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 1500) }))
    : [];

  const chatMessages = [
    { role: 'system', content: systemPrompt },
    ...recentHistory,
    { role: 'user', content: message.trim() },
  ];

  try {
    const { result } = await generateContentStrict({
      systemPrompt,
      messages: chatMessages,
      maxTokens: 700,
    });
    return result.text;
  } catch (err) {
    console.error('Ask AI Tutor Error:', err.message);
    throw err;
  }
};

/**
 * 2. AI Quiz Generator
 */
export const generateAIQuiz = async ({ topic, numQuestions = 5, difficulty = 'Medium', questionType = 'MCQ' }) => {
  const prompt = `Generate a structured JSON quiz on the topic "${topic}".
Number of questions: ${numQuestions}.
Difficulty: ${difficulty}.
Type: ${questionType}.

Return ONLY valid JSON array with this exact structure:
[
  {
    "questionText": "Question text here...",
    "type": "MCQ",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswerIndex": 0,
    "explanation": "Detailed explanation of why Option A is correct.",
    "topic": "${topic}",
    "difficulty": "${difficulty}"
  }
]`;

  try {
    const { result } = await generateContentStrict(prompt);
    const responseText = result.text;
    const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    throw new Error('Parsed response is not a valid JSON question array');
  } catch (err) {
    console.error('AI Quiz Generation Error:', err.message);
    throw err;
  }
};

/**
 * 3. AI Study Planner Generator
 */
export const generateAIStudyPlan = async ({ goal, durationValue, durationUnit = 'days', totalDays }) => {
  const unit = durationUnit === 'months' ? 'months' : 'days';
  const rawVal = Number(durationValue || totalDays) || 7;
  const clampedVal = unit === 'months'
    ? Math.min(12, Math.max(1, rawVal))
    : Math.min(30, Math.max(1, rawVal));

  const effectiveDays = unit === 'months' ? clampedVal * 30 : clampedVal;
  const durationLabel = `${clampedVal} ${unit === 'months' ? (clampedVal === 1 ? 'Month' : 'Months') : (clampedVal === 1 ? 'Day' : 'Days')}`;

  let granularityInstruction;
  let itemCount;
  let labelPrefix;

  if (effectiveDays <= 14) {
    itemCount = effectiveDays;
    labelPrefix = 'DAY';
    granularityInstruction = `Create exactly ${itemCount} sequential daily blocks ("DAY 1" to "DAY ${itemCount}").`;
  } else if (effectiveDays <= 45) {
    itemCount = Math.max(2, Math.ceil(effectiveDays / 7));
    labelPrefix = 'WEEK';
    granularityInstruction = `The total duration is ${durationLabel} (${effectiveDays} days). Break it into ${itemCount} sequential weekly blocks ("WEEK 1" to "WEEK ${itemCount}"), and in each task's "time" field include daily study hours & minutes (e.g. "1 hr 30 mins/day").`;
  } else {
    itemCount = unit === 'months' ? clampedVal : Math.max(2, Math.round(effectiveDays / 30));
    labelPrefix = 'MONTH';
    granularityInstruction = `The total duration is ${durationLabel}. Break it into ${itemCount} sequential monthly milestones ("MONTH 1" to "MONTH ${itemCount}"), and in each task's "time" field specify the weekly/daily study hours & minutes (e.g. "Week 1-2 • 1 hr 30 mins/day", "Week 3-4 • 2 hrs/day").`;
  }

  const prompt = `Generate a structured study roadmap JSON for the goal "${goal}" with total duration: ${durationLabel}.

Rules:
- ${granularityInstruction}
- Automatically decide realistic, effective study hours and minutes for each task based on the goal and ${durationLabel} timeline.
- Each block should have 3 to 4 concrete, actionable tasks.
- Each task "type" must be one of: "theory", "practice", "revision", "project", "mock".
- Return ONLY a valid JSON array (no markdown fences, no extra text) with this exact shape:
[
  {
    "day": 1,
    "label": "${labelPrefix} 1",
    "title": "Topic / Milestone Title",
    "focus": "One concise sentence describing what will be achieved in this phase.",
    "tasks": [
      { "time": "1 hr 30 mins/day", "task": "Specific actionable study task", "type": "theory", "completed": false }
    ]
  }
]`;

  const allowedTypes = new Set(['theory', 'practice', 'revision', 'mock', 'project']);

  try {
    const { result } = await generateContentStrict(prompt);
    const responseText = result.text;
    const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const schedule = parsed.map((item, idx) => ({
        day: Number(item.day) || idx + 1,
        label: String(item.label || `${labelPrefix} ${idx + 1}`).toUpperCase(),
        title: String(item.title || `${labelPrefix} ${idx + 1}`),
        focus: String(item.focus || ''),
        tasks: Array.isArray(item.tasks)
          ? item.tasks.map((t) => {
              const rawType = String(t.type || 'theory').toLowerCase().trim();
              return {
                time: String(t.time || '1 hr'),
                task: String(t.task || ''),
                type: allowedTypes.has(rawType) ? rawType : 'practice',
                completed: false,
              };
            })
          : [],
      }));
      return { schedule, durationLabel, effectiveDays };
    }
    throw new Error('Parsed response is not a valid JSON study plan array');
  } catch (err) {
    console.error('AI Study Plan Error:', err.message);
    throw err;
  }
};

/**
 * 4. AI Summarizer & Flashcards
 */
export const summarizeLesson = async ({ title, content }) => {
  const prompt = `Summarize this lesson text titled "${title}":\n${content}\n
Return ONLY valid JSON object: { "summary": "...", "keyPoints": ["..."], "flashcards": [{ "front": "...", "back": "..." }] }`;

  try {
    const { result } = await generateContentStrict(prompt);
    const responseText = result.text;
    const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    if (parsed.summary) return parsed;
    throw new Error('Parsed response missing summary field');
  } catch (err) {
    console.error('AI Summarizer Error:', err.message);
    throw err;
  }
};

/**
 * 5. Admin AI Course Content Generator
 */
export const generateCourseContent = async ({ title, category, level }) => {
  const prompt = `Generate a JSON course curriculum outline for title "${title}", category "${category || 'General'}", level "${level}".
Return ONLY a valid JSON object with this exact structure:
{
  "title": "${title}",
  "subtitle": "Concise 1-sentence subtitle...",
  "description": "2-3 sentence course overview...",
  "learningObjectives": ["Objective 1", "Objective 2", "Objective 3", "Objective 4"],
  "modules": [
    { "title": "Module 1: ...", "description": "Short module summary" },
    { "title": "Module 2: ...", "description": "Short module summary" },
    { "title": "Module 3: ...", "description": "Short module summary" }
  ],
  "tags": ["tag1", "tag2", "tag3"]
}`;

  try {
    const { result } = await generateContentStrict(prompt);
    const responseText = result.text;
    const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    if (parsed.title || parsed.description) return parsed;
    throw new Error('Parsed response missing course content fields');
  } catch (err) {
    console.error('AI Admin Course Content Error:', err.message);
    throw err;
  }
};
