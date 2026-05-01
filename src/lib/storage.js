export const STORAGE_KEYS = {
  IDEA_PERSONALIZATIONS: "pathforge.ideaPersonalizations",
  SKILL_PERSONALIZATIONS: "pathforge.skillPersonalizations",
  CUSTOM_ROADMAPS: "pathforge.customRoadmaps",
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