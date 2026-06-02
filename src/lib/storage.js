import { getCurrentUserId } from "./supabase";
import { syncProgressToDb } from "./db";

export const STORAGE_KEYS = {
  IDEA_PERSONALIZATIONS: "pathforge.ideaPersonalizations",
  SKILL_PERSONALIZATIONS: "pathforge.skillPersonalizations",
  CUSTOM_ROADMAPS: "pathforge.customRoadmaps",
  PROGRESS: "pathforge.progress",
  PROJECT_RECS: "pathforge.projectRecs",
  ANALYTICS: "pathforge.analytics",
};

export function readStorage(key, fallbackValue) {
  if (typeof window === "undefined") {
    return fallbackValue;
  }

  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallbackValue;
  } catch {
    return fallbackValue;
  }
}

export function writeStorage(key, value) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore write failures
  }
}

export function upsertRecordMap(storageKey, recordKey, data) {
  const existing = readStorage(storageKey, {});
  const updated = {
    ...existing,
    [recordKey]: {
      data,
      savedAt: new Date().toISOString(),
    },
  };

  writeStorage(storageKey, updated);
  return updated;
}

export function getProgress(roadmapId) {
  const all = readStorage(STORAGE_KEYS.PROGRESS, {});
  return all[roadmapId] || { completed: [], lastActiveDate: null, streak: 0 };
}

export function toggleMilestone(roadmapId, phaseIndex) {
  const progress = getProgress(roadmapId);
  const isNowComplete = !progress.completed.includes(phaseIndex);
  let { streak, lastActiveDate } = progress;

  if (isNowComplete) {
    const today = new Date().toISOString().split("T")[0];
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const yesterday = d.toISOString().split("T")[0];

    if (!lastActiveDate) {
      streak = 1;
    } else if (lastActiveDate === today) {
      // already logged progress today — keep streak
    } else if (lastActiveDate === yesterday) {
      streak += 1;
    } else {
      streak = 1;
    }

    lastActiveDate = today;
  }

  const completed = isNowComplete
    ? [...progress.completed, phaseIndex]
    : progress.completed.filter((i) => i !== phaseIndex);

  const updated = { completed, lastActiveDate, streak };
  const all = readStorage(STORAGE_KEYS.PROGRESS, {});
  writeStorage(STORAGE_KEYS.PROGRESS, { ...all, [roadmapId]: updated });

  // Supabase sync (fire-and-forget)
  getCurrentUserId()
    .then((userId) => {
      if (userId) return syncProgressToDb(userId, roadmapId, updated);
    })
    .catch(() => {});

  return { updated, isNowComplete };
}

export function getCachedRecs(roadmapId, phaseIndex) {
  const all = readStorage(STORAGE_KEYS.PROJECT_RECS, {});
  return all[`${roadmapId}:${phaseIndex}`] || null;
}

export function setCachedRecs(roadmapId, phaseIndex, recs) {
  const all = readStorage(STORAGE_KEYS.PROJECT_RECS, {});
  writeStorage(STORAGE_KEYS.PROJECT_RECS, { ...all, [`${roadmapId}:${phaseIndex}`]: recs });
}
