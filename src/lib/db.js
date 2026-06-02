/**
 * db.js — Supabase database operations.
 * All functions are fire-safe: they silently no-op if Supabase isn't configured
 * or the user isn't signed in, so localStorage remains the fallback.
 */
import { supabase } from "./supabase";

// ─── Progress ─────────────────────────────────────────────────────────────────

export async function syncProgressToDb(userId, roadmapId, progress) {
  if (!supabase || !userId) return;
  try {
    await supabase.from("roadmap_progress").upsert(
      {
        user_id: userId,
        roadmap_id: roadmapId,
        completed_phases: progress.completed,
        streak: progress.streak,
        last_active_date: progress.lastActiveDate,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,roadmap_id" }
    );
  } catch {
    // ignore — localStorage already saved
  }
}

export async function loadProgressFromDb(userId, roadmapId) {
  if (!supabase || !userId) return null;
  try {
    const { data } = await supabase
      .from("roadmap_progress")
      .select("*")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId)
      .single();

    if (!data) return null;
    return {
      completed: data.completed_phases || [],
      streak: data.streak || 0,
      lastActiveDate: data.last_active_date || null,
    };
  } catch {
    return null;
  }
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export async function insertAnalyticsEvent(userId, event) {
  if (!supabase || !userId) return;
  try {
    await supabase.from("analytics_events").insert({
      user_id: userId,
      event_type: event.type,
      roadmap_id: event.roadmapId || null,
      skill_id: event.skillId || null,
      skill_name: event.skillName || event.title || null,
      phase_index: event.phaseIndex ?? null,
      phase_title: event.phaseName || event.phaseTitle || null,
      metadata: event,
      created_at: new Date().toISOString(),
    });
  } catch {
    // ignore — event is already in localStorage
  }
}

// ─── Professor queries ────────────────────────────────────────────────────────

export async function fetchAllAnalyticsEvents() {
  if (!supabase) return [];
  try {
    const { data } = await supabase
      .from("analytics_events")
      .select("*")
      .order("created_at", { ascending: false });
    return data || [];
  } catch {
    return [];
  }
}

export async function fetchAllProgress() {
  if (!supabase) return [];
  try {
    const { data } = await supabase
      .from("roadmap_progress")
      .select("*, profiles(email, name, college)");
    return data || [];
  } catch {
    return [];
  }
}

export async function fetchAllProfiles() {
  if (!supabase) return [];
  try {
    const { data } = await supabase.from("profiles").select("*");
    return data || [];
  } catch {
    return [];
  }
}
