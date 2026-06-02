import { STORAGE_KEYS, readStorage, writeStorage } from "./storage";
import { getCurrentUserId } from "./supabase";
import { insertAnalyticsEvent } from "./db";

// ─── pathforge.analytics (AI-generated roadmaps) ─────────────────────────────

function trackEvent(event) {
  const payload = { ...event, timestamp: new Date().toISOString() };

  // localStorage (always)
  const data = readStorage(STORAGE_KEYS.ANALYTICS, { events: [] });
  writeStorage(STORAGE_KEYS.ANALYTICS, {
    events: [...(data.events || []), payload],
  });

  // Supabase (fire-and-forget — doesn't block UI)
  getCurrentUserId()
    .then((userId) => {
      if (userId) return insertAnalyticsEvent(userId, payload);
    })
    .catch(() => {});
}

export function trackRoadmapCreated({ roadmapId, title, totalPhases, context }) {
  trackEvent({ type: "roadmap_created", roadmapId, title, totalPhases, context });
}

export function trackMilestoneCompleted({ roadmapId, phaseIndex, phaseName }) {
  trackEvent({ type: "milestone_completed", roadmapId, phaseIndex, phaseName });
}

export function getAnalyticsData() {
  return readStorage(STORAGE_KEYS.ANALYTICS, { events: [] });
}

// ─── pf_analytics (base skill roadmaps on SkillRoadmapsPage) ─────────────────

const PF_ANALYTICS_KEY = "pf_analytics";

function readPfAnalytics() {
  return readStorage(PF_ANALYTICS_KEY, { roadmapsStarted: [], milestonesCompleted: [] });
}

export function trackPfRoadmapStarted({ skillId, skillName }) {
  const data = readPfAnalytics();
  const entry = { skillId, skillName, timestamp: new Date().toISOString() };
  writeStorage(PF_ANALYTICS_KEY, {
    ...data,
    roadmapsStarted: [...data.roadmapsStarted, entry],
  });

  getCurrentUserId()
    .then((userId) => {
      if (userId)
        return insertAnalyticsEvent(userId, {
          type: "pf_roadmap_started",
          skillId,
          skillName,
          ...entry,
        });
    })
    .catch(() => {});
}

export function trackPfMilestoneCompleted({ skillId, phaseIndex, phaseTitle }) {
  const data = readPfAnalytics();
  const entry = { skillId, phaseIndex, phaseTitle, timestamp: new Date().toISOString() };
  writeStorage(PF_ANALYTICS_KEY, {
    ...data,
    milestonesCompleted: [...data.milestonesCompleted, entry],
  });

  getCurrentUserId()
    .then((userId) => {
      if (userId)
        return insertAnalyticsEvent(userId, {
          type: "pf_milestone_completed",
          skillId,
          phaseIndex,
          phaseTitle,
          ...entry,
        });
    })
    .catch(() => {});
}

export function getPfAnalyticsData() {
  return readPfAnalytics();
}
