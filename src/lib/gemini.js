const MODEL = "gemini-2.5-flash";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

function extractTextFromCandidate(responseJson) {
  const candidates = responseJson?.candidates;

  if (!Array.isArray(candidates) || candidates.length === 0) {
    throw new Error("Gemini returned no candidates. Please retry.");
  }

  const parts = candidates[0]?.content?.parts;
  const textPart = Array.isArray(parts) ? parts.find((part) => typeof part?.text === "string") : null;

  if (!textPart?.text) {
    const finishReason = candidates[0]?.finishReason;
    throw new Error(
      finishReason
        ? `Gemini could not complete the response (${finishReason}). Please adjust your prompt and retry.`
        : "Gemini returned an empty response. Please retry."
    );
  }

  return textPart.text.trim();
}

function parseJson(text) {
  if (!text) {
    throw new Error("Received an empty response from Gemini.");
  }

  const fenced = text.match(/```json\s*([\s\S]*?)```/i) || text.match(/```\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) {
      throw new Error("Gemini did not return valid JSON.");
    }

    return JSON.parse(candidate.slice(start, end + 1));
  }
}

async function requestGeminiJson({ systemPrompt, userPrompt, temperature = 0.4 }) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("Missing API key. Add VITE_GEMINI_API_KEY to your .env file.");
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    let errorMessage = `Gemini request failed with status ${response.status}.`;

    try {
      const payload = await response.json();
      errorMessage = payload?.error?.message || errorMessage;
    } catch {
      // ignore parsing failure
    }

    throw new Error(errorMessage);
  }

  const payload = await response.json();
  const text = extractTextFromCandidate(payload);
  return parseJson(text);
}

const GLOBAL_SYSTEM_PROMPT = `
You are PathForge AI, a focused mentor for Indian B.Tech students (2nd and 3rd year).
Return practical, realistic outputs for limited weekly time.
Always return strict JSON only. Do not wrap JSON in markdown.
Include high-quality public learning resources.
`;

export async function generatePersonalizedIdea({ idea, knownTech, weeklyTime, goal, context }) {
  const prompt = `
Personalize this project idea for the student profile below.

Idea:
${JSON.stringify(idea, null, 2)}

Student Inputs:
- Known tech: ${knownTech}
- Weekly time: ${weeklyTime}
- Goal: ${goal}
- Extra context: ${context || "Not provided"}

Return JSON with this exact shape:
{
  "adjustedProjectScope": "string",
  "recommendedTechStack": ["string"],
  "suggestedTimeline": [
    { "phase": "string", "focus": "string", "deliverable": "string" }
  ],
  "resourceLinks": [
    { "title": "string", "url": "string", "whyUseful": "string" }
  ],
  "executionTips": ["string"]
}

Constraints:
- Keep scope realistic for a college student.
- Timeline must have 3-5 phases.
- Include 2-3 resource links.
- Use concise language.
`;

  return requestGeminiJson({ systemPrompt: GLOBAL_SYSTEM_PROMPT, userPrompt: prompt, temperature: 0.4 });
}

export async function generateProjectRecommendations({ milestoneTopic, phaseIndex, totalPhases, roadmapTitle }) {
  const difficultyLevel = phaseIndex === 0 ? "beginner" : phaseIndex < totalPhases - 1 ? "intermediate" : "advanced";

  const prompt = `
Recommend 3 open source GitHub projects for a student who just completed this learning milestone.

Roadmap: ${roadmapTitle || "General Tech Roadmap"}
Milestone completed: ${milestoneTopic}
Student level at this stage: ${difficultyLevel} (phase ${phaseIndex + 1} of ${totalPhases})

Return a JSON array of exactly 3 objects:
[
  {
    "name": "string — short display name of the project",
    "repoPath": "string — owner/repo format e.g. 'facebook/react'",
    "description": "string — one sentence what this project does",
    "whyRelevant": "string — one sentence connecting this repo to the completed milestone topic",
    "difficulty": "Beginner" | "Intermediate" | "Advanced"
  }
]

Rules:
- Only use well-known, popular, actively maintained real repositories that definitely exist on GitHub
- Pick projects that directly use the concept from the completed milestone
- Order them beginner → intermediate → advanced contribution complexity
- Use real owner/repo paths that actually exist (e.g. 'torvalds/linux', 'microsoft/vscode', 'vercel/next.js')
- Do not invent repository names
`;

  const result = await requestGeminiJson({ systemPrompt: GLOBAL_SYSTEM_PROMPT, userPrompt: prompt, temperature: 0.3 });
  return Array.isArray(result) ? result : [];
}

export async function generateProjectBrief({ roadmapTitle, completedPhaseNames, targetGoal }) {
  const prompt = `
Create a project brief and README template for a student who has completed these learning milestones.

Roadmap: ${roadmapTitle}
Completed milestones: ${completedPhaseNames.join(", ")}
Student's goal: ${targetGoal || "Internship"}

Return JSON with this exact shape:
{
  "prd": {
    "title": "string — short project name (3-5 words)",
    "problemStatement": "string — 2-3 sentences explaining what real problem this project solves",
    "features": ["string — one MVP feature each, 5-7 total, specific and buildable"],
    "techStack": ["string — specific technologies from the completed milestones"],
    "buildSteps": ["string — 6-8 ordered actionable steps to build this project from scratch"]
  },
  "readmeTemplate": "string — complete GitHub README in markdown. Include sections: project title as # heading, short description, ## Tech Stack, ## Features (bullet list), ## Getting Started (with placeholder commands), ## How to Contribute, ## License. Use real markdown formatting. Do NOT describe what to write — write the actual content."
}

Rules:
- The project must use only concepts from the completed milestones, nothing beyond
- Features should be completable in 3-4 weeks by a college student working part-time
- README must be actual markdown content, ready to copy-paste to GitHub
- Keep language practical, not motivational
`;

  return requestGeminiJson({ systemPrompt: GLOBAL_SYSTEM_PROMPT, userPrompt: prompt, temperature: 0.5 });
}

export async function generatePersonalizedSkillRoadmap({
  skillName,
  baseRoadmap,
  currentLevel,
  timelineMonths,
  notes,
}) {
  const prompt = `
Personalize this skill roadmap.

Skill: ${skillName}
Base roadmap:
${JSON.stringify(baseRoadmap, null, 2)}

Student Inputs:
- Current level: ${currentLevel}
- Timeline: ${timelineMonths}
- Additional notes: ${notes || "Not provided"}

Return JSON with this exact shape:
{
  "summary": "string",
  "phases": [
    {
      "phase": "string",
      "duration": "string",
      "whatToLearn": ["string"],
      "milestone": "string",
      "resources": [{ "title": "string", "url": "string" }]
    }
  ],
  "weeklyPlan": ["string"],
  "focusAdvice": ["string"]
}

Constraints:
- Keep phases realistic for the provided timeline.
- Include 3-5 phases.
- Tailor recommendations to current level.
`;

  return requestGeminiJson({ systemPrompt: GLOBAL_SYSTEM_PROMPT, userPrompt: prompt, temperature: 0.35 });
}

export async function generateCustomRoadmap({
  interests,
  currentSkills,
  studyYear,
  targetGoal,
  timelineMonths,
  extraNotes,
}) {
  const prompt = `
Create a personalized growth roadmap for this student.

Inputs:
- Interests: ${interests.join(", ") || "Not provided"}
- Current skills: ${currentSkills}
- Year of study: ${studyYear}
- Goal: ${targetGoal}
- Timeline months: ${timelineMonths}
- Extra notes: ${extraNotes || "Not provided"}

Return JSON with this exact shape:
{
  "roadmapTitle": "string",
  "overview": "string",
  "phases": [
    {
      "phase": "string",
      "duration": "string",
      "priorities": ["string"],
      "projectSuggestions": ["string"],
      "resources": [{ "title": "string", "url": "string" }],
      "weeklyHoursSuggestion": "string"
    }
  ],
  "skillPriorityOrder": ["string"],
  "weeklyRhythm": ["string"],
  "checkpointQuestions": ["string"]
}

Constraints:
- 4-6 phases.
- Keep it actionable and placement-aware for Indian B.Tech context.
- Avoid vague motivational lines.
`;

  return requestGeminiJson({ systemPrompt: GLOBAL_SYSTEM_PROMPT, userPrompt: prompt, temperature: 0.4 });
}