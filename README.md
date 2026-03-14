# Prompt Intelligence System – LLM-Powered Intent Router

A Node.js service that **classifies** user intent and **routes** each request to a specialized AI persona (code expert, data analyst, writing coach, career advisor). Instead of one giant prompt, it uses a two-step pipeline: *classify, then respond*.

---

## Features

- Intent classifier that outputs strict JSON: `{ "intent": string, "confidence": number }`.
- Four expert personas:
  - `code` – coding assistant
  - `data` – data analyst
  - `writing` – writing coach
  - `career` – career advisor
- “Unclear” handling: asks a clarifying question instead of guessing.
- Confidence threshold: if confidence \< 0.7, treat as `unclear`.
- JSON Lines logging (`route_log.jsonl`) for every request.
- Pluggable LLM backend:
  - Real OpenAI-compatible API (production).
  - Local mock LLM for development (no external access required).

---

## Architecture Overview

High-level flow:

1. **Classify**  
   `classify_intent(message)`:
   - Sends a short classifier system prompt + user message to the LLM.
   - Expects only JSON with `intent` and `confidence`.
   - Safely parses JSON with a `try/catch`.
   - On any error, returns `{ intent: "unclear", confidence: 0.0 }`.

2. **Route and respond**  
   `route_and_respond(message, intentResult)`:
   - If `intentResult.intent === "unclear"` → returns a clarifying question.
   - Otherwise, looks up an expert persona prompt from `EXPERT_PROMPTS[intent]`.
   - Calls the LLM again with:
     - `system`: expert persona prompt
     - `user`: original message
   - Returns the final response text.

3. **Orchestrate & log**  
   `handleMessage(message)`:
   - Calls `classify_intent(message)`.
   - Applies a confidence threshold (0.7):
     - If `confidence < 0.7`, overrides intent to `"unclear"`.
   - Calls `route_and_respond(message, effectiveIntent)`.
   - Logs a JSON object to `route_log.jsonl`:
     - `intent`, `confidence`, `user_message`, `final_response`, `timestamp`.
   - Returns `{ intentResult, finalResponse }`.

Core design pattern: **intent-based routing** with specialized prompts instead of one monolithic prompt.

---

## Project Structure

```txt
prompt-intelligence-system/
├── src/
│   ├── prompts.js      # Expert personas + classifier prompt
│   ├── llmClient.js    # LLM abstraction (real or mock)
│   ├── router.js       # classify_intent, route_and_respond, handleMessage
│   ├── logger.js       # JSONL logging to route_log.jsonl
│   └── app.js          # CLI entry point
├── route_log.jsonl     # JSON Lines log file (one event per line)
├── .env                # Environment configuration
└── package.json

Setup
1. Install dependencies
npm install
(If you created the project manually, at minimum: axios, dotenv.)

2. Environment variables
Create a .env file in the project root:

Option A – Mock LLM (no external API, recommended for local dev)

MOCK_LLM=true

# These are ignored in mock mode but kept for future real usage
LLM_API_KEY=dummy
LLM_BASE_URL=https://api.openai.com/v1/chat/completions
LLM_MODEL=gpt-4.1-mini
In this mode, llmClient.js uses a local mockLLM function that:

For classifier calls: returns JSON { intent, confidence } based on simple keyword rules.

For persona calls: returns short persona-style text.

This fully exercises the pipeline without OpenAI access.

Option B – Real OpenAI-compatible API (if you have access)

MOCK_LLM=false
LLM_API_KEY=your_real_key_here
LLM_BASE_URL=https://api.openai.com/v1/chat/completions
LLM_MODEL=gpt-4.1-mini
Or point LLM_BASE_URL and LLM_MODEL to a local OpenAI-compatible server (LocalAI, vLLM, LM Studio, etc.).

Running the CLI
Start the interactive CLI:


npm start
You’ll see:

LLM Intent Router CLI
Type your message and press Enter. Type "exit" to quit.
Type messages like:

how do i sort a list of objects in python?

what's the average of these numbers: 12, 45, 23, 67, 34

This paragraph sounds awkward, can you help me fix it?

I'm preparing for a job interview, any tips?

Can you write me a poem about clouds?

For each, the CLI prints:

Detected intent and confidence.

Final response (from the corresponding persona, or clarification for unclear).

All interactions are logged to route_log.jsonl.

Key Components
Prompts (src/prompts.js)
EXPERT_PROMPTS:

code: senior engineer persona, production-quality code, minimal chatter.

data: analyst persona, distributions/correlations/anomalies, suggests charts.

writing: writing coach persona, focuses on clarity/structure/tone, doesn’t fully rewrite.

career: pragmatic career advisor, concrete actions, asks about goals/experience.

CLASSIFIER_PROMPT:

Instructs the LLM to choose one label from: code, data, writing, career, unclear.

Must respond with a single JSON object: { "intent": "...", "confidence": 0.0-1.0 }.

No extra text or formatting.

LLM client (src/llmClient.js)
callLLM(messages):

If MOCK_LLM=true → mockLLM(messages):

Simulates classifier and persona behavior using keywords.

If MOCK_LLM=false → POST to LLM_BASE_URL with { model, messages } and Authorization: Bearer LLM_API_KEY.

This abstraction makes it easy to swap between mock and any OpenAI-compatible provider.

Router (src/router.js)
classify_intent(message):

Sends classifier system prompt + user message.

Tries JSON.parse(raw); on error or invalid shape, returns { intent: 'unclear', confidence: 0.0 }.

route_and_respond(message, intentResult):

If intentResult.intent === 'unclear':

Returns:
"I am not sure what you need. Are you asking for help with coding, data analysis, writing, or career advice?"

Else:

Looks up EXPERT_PROMPTS[intent].

Calls LLM with persona system prompt + user message.

Returns final text (or a safe fallback string).

handleMessage(message):

Gets intentResult from classify_intent.

Applies confidence threshold (0.7):

If confidence < 0.7, overrides intent to 'unclear'.

Calls route_and_respond with the effective intent.

Logs and returns { intentResult, finalResponse }.

Logger (src/logger.js)
logRouteEvent(event):

Appends JSON.stringify(event) + '\n' to route_log.jsonl.

Each line is a standalone JSON object, ideal for log streaming and analysis.

Testing
You can manually test using the CLI (npm start) with the sample messages:

how do i sort a list of objects in python?

explain this sql query for me

This paragraph sounds awkward, can you help me fix it?

I'm preparing for a job interview, any tips?

what's the average of these numbers: 12, 45, 23, 67, 34

Help me make this better.

I need to write a function that takes a user id and returns their profile, but also i need help with my resume.

hey

Can you write me a poem about clouds?

Rewrite this sentence to be more professional.

I'm not sure what to do with my career.

what is a pivot table

fxi thsi bug pls: for i in range(10) print(i)

How do I structure a cover letter?

My boss says my writing is too verbose.

Check route_log.jsonl to verify each interaction is logged.

Design Choices (for interviews)
Two-step pipeline: small, cheap classification prompt + focused expert prompt yields better, more specialized answers than one monolithic prompt.

Config-driven personas: prompts live in prompts.js and are referenced by intent keys, so personas can evolve without changing routing code.

Robust parsing: classifier output is strictly validated; any malformed JSON or low confidence becomes unclear with a clarifying question.

Vendor-agnostic LLM client: callLLM hides provider details; supports both real OpenAI-compatible APIs and a local mock for environments without API access.

Structured logging: JSON Lines logging (route_log.jsonl) provides a clear audit trail of routing decisions and model outputs.