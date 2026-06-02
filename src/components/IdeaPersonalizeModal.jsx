import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LoadingState from "./LoadingState";
import { generatePersonalizedIdea } from "../lib/gemini";
import { STORAGE_KEYS, readStorage, upsertRecordMap, getProgress, toggleMilestone } from "../lib/storage";
import { trackRoadmapCreated } from "../lib/analytics";

const WEEKLY_TIME_OPTIONS = ["<5 hrs", "5-10 hrs", "10+ hrs"];
const GOAL_OPTIONS = ["Resume", "Learn", "Hackathon", "Internship", "Open Source"];

function formatOutputForCopy(idea, data) {
  const timeline = (data.suggestedTimeline || [])
    .map((phase, index) => `${index + 1}. ${phase.phase}: ${phase.focus} | Deliverable: ${phase.deliverable}`)
    .join("\n");

  const resources = (data.resourceLinks || [])
    .map((item, index) => `${index + 1}. ${item.title} - ${item.url} (${item.whyUseful})`)
    .join("\n");

  const tips = (data.executionTips || []).map((tip, index) => `${index + 1}. ${tip}`).join("\n");

  return [
    `PathForge - Personalized Idea`,
    `Idea: ${idea.title}`,
    "",
    `Adjusted Scope:\n${data.adjustedProjectScope || "N/A"}`,
    "",
    `Recommended Tech Stack:\n${(data.recommendedTechStack || []).join(", ") || "N/A"}`,
    "",
    `Suggested Timeline:\n${timeline || "N/A"}`,
    "",
    `Resources:\n${resources || "N/A"}`,
    "",
    `Execution Tips:\n${tips || "N/A"}`,
  ].join("\n");
}

function IdeaPersonalizeModal({ idea, onClose }) {
  const [knownTech, setKnownTech] = useState("");
  const [weeklyTime, setWeeklyTime] = useState(WEEKLY_TIME_OPTIONS[1]);
  const [goal, setGoal] = useState(GOAL_OPTIONS[0]);
  const [context, setContext] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [progress, setProgress] = useState({ completed: [], lastActiveDate: null, streak: 0 });

  const roadmapId = idea?.id ? `idea_${idea.id}` : null;
  const totalPhases = result?.suggestedTimeline?.length || 0;
  const completedCount = progress.completed.length;
  const progressPercent = totalPhases > 0 ? Math.round((completedCount / totalPhases) * 100) : 0;

  useEffect(() => {
    if (!idea) {
      return;
    }

    const stored = readStorage(STORAGE_KEYS.IDEA_PERSONALIZATIONS, {});
    const existing = stored[idea.id]?.data;

    setResult(existing || null);
    setError("");
    setCopyStatus("");
    setKnownTech("");
    setWeeklyTime(WEEKLY_TIME_OPTIONS[1]);
    setGoal(GOAL_OPTIONS[0]);
    setContext("");

    if (roadmapId) {
      setProgress(getProgress(roadmapId));
    }
  }, [idea]);

  const canGenerate = useMemo(() => knownTech.trim().length > 0 && !loading, [knownTech, loading]);

  if (!idea) {
    return null;
  }

  async function handleGenerate(event) {
    event.preventDefault();

    if (!knownTech.trim()) {
      setError("Please add at least one known language or technology.");
      return;
    }

    setLoading(true);
    setError("");
    setCopyStatus("");

    try {
      const output = await generatePersonalizedIdea({
        idea,
        knownTech: knownTech.trim(),
        weeklyTime,
        goal,
        context: context.trim(),
      });

      setResult(output);
      upsertRecordMap(STORAGE_KEYS.IDEA_PERSONALIZATIONS, idea.id, output);

      trackRoadmapCreated({
        roadmapId,
        title: idea.title,
        totalPhases: output.suggestedTimeline?.length || 0,
        context: idea.domain || idea.title,
      });

      // Reset progress for fresh generation
      setProgress({ completed: [], lastActiveDate: null, streak: 0 });
    } catch (err) {
      setError(err.message || "Unable to generate right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleTogglePhase(phaseIndex) {
    if (!roadmapId) return;
    const { updated } = toggleMilestone(roadmapId, phaseIndex);
    setProgress(updated);
  }

  async function handleCopy() {
    if (!result) {
      return;
    }

    try {
      await navigator.clipboard.writeText(formatOutputForCopy(idea, result));
      setCopyStatus("Copied to clipboard.");
    } catch {
      setCopyStatus("Copy failed. Please try again.");
    }
  }

  function handleExport() {
    if (!result) {
      return;
    }

    const text = formatOutputForCopy(idea, result);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = href;
    anchor.download = `pathforge-${idea.id}-plan.txt`;
    anchor.click();

    URL.revokeObjectURL(href);
  }

  return (
    <AnimatePresence>
      <motion.div
        key={idea.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6"
      >
        <motion.section
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.99 }}
          transition={{ duration: 0.2 }}
          className="pf-panel pf-scroll max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-6"
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Personalize Project Idea</p>
              <h3 className="mt-2 text-xl font-semibold text-slate-100">{idea.title}</h3>
              <p className="mt-1 text-sm text-slate-400">{idea.description}</p>
            </div>
            <button type="button" onClick={onClose} className="pf-button rounded-lg px-3 py-1.5 text-sm">
              Close
            </button>
          </div>

          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-200">
                What languages/tech do you already know?
              </label>
              <input
                value={knownTech}
                onChange={(event) => setKnownTech(event.target.value)}
                placeholder="Example: Java, Python, React"
                className="pf-input w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-200">How much time per week?</label>
                <select
                  value={weeklyTime}
                  onChange={(event) => setWeeklyTime(event.target.value)}
                  className="pf-input w-full rounded-lg px-3 py-2 text-sm"
                >
                  {WEEKLY_TIME_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-200">Your goal for this project?</label>
                <select value={goal} onChange={(event) => setGoal(event.target.value)} className="pf-input w-full rounded-lg px-3 py-2 text-sm">
                  {GOAL_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-200">Any other context (optional)</label>
              <textarea
                value={context}
                onChange={(event) => setContext(event.target.value)}
                rows={3}
                placeholder="Example: I have semester exams in two months."
                className="pf-input w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            {error && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{error}</p>}

            <button type="submit" disabled={!canGenerate} className="pf-button-accent w-full rounded-lg px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? "Generating your version..." : "Generate My Version"}
            </button>
          </form>

          {loading && <div className="mt-4"><LoadingState message="Forging a personalized scope with Gemini..." /></div>}

          {result && !loading && (
            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Your Personalized Output</h4>
                <div className="flex gap-2">
                  <button type="button" onClick={handleCopy} className="pf-button rounded-lg px-3 py-1.5 text-xs">
                    Copy
                  </button>
                  <button type="button" onClick={handleExport} className="pf-button rounded-lg px-3 py-1.5 text-xs">
                    Export
                  </button>
                </div>
              </div>

              {copyStatus && <p className="text-xs text-teal-200">{copyStatus}</p>}

              {/* Progress bar */}
              {totalPhases > 0 && (
                <div className="pf-panel rounded-xl p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm text-slate-300">
                      {completedCount} of {totalPhases} phases complete
                      <span className="ml-2 text-teal-400">{progressPercent}%</span>
                    </span>
                    {progress.streak > 0 && (
                      <span className="flex items-center gap-1 text-sm text-amber-300">
                        <span>&#128293;</span>
                        <span>{progress.streak} day streak</span>
                      </span>
                    )}
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-teal-400 transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Adjusted Scope</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">{result.adjustedProjectScope}</p>
              </section>

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Recommended Tech Stack</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(result.recommendedTechStack || []).map((stack) => (
                    <span key={stack} className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200">
                      {stack}
                    </span>
                  ))}
                </div>
              </section>

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Suggested Timeline</p>
                <div className="mt-3 space-y-3">
                  {(result.suggestedTimeline || []).map((phase, index) => {
                    const isComplete = progress.completed.includes(index);
                    return (
                      <div
                        key={`${phase.phase}-${index}`}
                        className={`rounded-lg border p-3 transition-colors ${
                          isComplete ? "border-teal-700/40 bg-teal-400/5" : "border-slate-800 bg-slate-900/60"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleTogglePhase(index)}
                            aria-label={isComplete ? "Mark incomplete" : "Mark complete"}
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                              isComplete
                                ? "border-teal-500 bg-teal-500/20 text-teal-300"
                                : "border-slate-600 bg-transparent hover:border-slate-400"
                            }`}
                          >
                            {isComplete && (
                              <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                                <path d="M1 4L3.5 6.5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </button>
                          <p className={`text-sm font-semibold ${isComplete ? "text-teal-200" : "text-slate-100"}`}>
                            {phase.phase}
                          </p>
                          {isComplete && (
                            <span className="rounded-full border border-teal-700/40 bg-teal-400/10 px-2 py-0.5 text-xs text-teal-300">
                              Done
                            </span>
                          )}
                        </div>
                        <p className="mt-1 pl-7 text-sm text-slate-300">{phase.focus}</p>
                        <p className="mt-1 pl-7 text-xs text-slate-400">Deliverable: {phase.deliverable}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Resource Links</p>
                <div className="mt-3 space-y-2">
                  {(result.resourceLinks || []).map((resource, index) => (
                    <div key={`${resource.url}-${index}`} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                      <a href={resource.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-teal-200 hover:text-teal-100">
                        {resource.title}
                      </a>
                      <p className="mt-1 text-xs text-slate-400">{resource.whyUseful}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Execution Tips</p>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {(result.executionTips || []).map((tip, index) => (
                    <li key={`${tip}-${index}`}>� {tip}</li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}

export default IdeaPersonalizeModal;