import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LoadingState from "./LoadingState";
import ProjectBriefModal from "./ProjectBriefModal";
import { generatePersonalizedSkillRoadmap, generateProjectRecommendations, generateProjectBrief } from "../lib/gemini";
import { STORAGE_KEYS, readStorage, upsertRecordMap, getProgress, toggleMilestone, getCachedRecs, setCachedRecs } from "../lib/storage";
import { trackRoadmapCreated, trackMilestoneCompleted } from "../lib/analytics";

const LEVEL_OPTIONS = ["Beginner", "Intermediate", "Advanced"];

const DIFFICULTY_STYLES = {
  Beginner: "border-emerald-700/50 bg-emerald-400/10 text-emerald-300",
  Intermediate: "border-amber-700/50 bg-amber-400/10 text-amber-300",
  Advanced: "border-rose-700/50 bg-rose-400/10 text-rose-300",
};

function formatSkillOutput(skill, data) {
  const phases = (data.phases || [])
    .map((phase, index) => {
      const learn = (phase.whatToLearn || []).join(" | ");
      const resources = (phase.resources || []).map((item) => `${item.title}: ${item.url}`).join("; ");

      return [
        `${index + 1}. ${phase.phase} (${phase.duration})`,
        `Learn: ${learn}`,
        `Milestone: ${phase.milestone}`,
        `Resources: ${resources || "N/A"}`,
      ].join("\n");
    })
    .join("\n\n");

  return [
    `PathForge - ${skill.name} Personalized Roadmap`,
    "",
    data.summary || "",
    "",
    phases,
    "",
    "Weekly Plan:",
    ...(data.weeklyPlan || []).map((item, index) => `${index + 1}. ${item}`),
    "",
    "Focus Advice:",
    ...(data.focusAdvice || []).map((item, index) => `${index + 1}. ${item}`),
  ].join("\n");
}

function ProjectRecCard({ project }) {
  const style = DIFFICULTY_STYLES[project.difficulty] || DIFFICULTY_STYLES.Intermediate;
  const githubUrl = `https://github.com/${project.repoPath}`;

  return (
    <a
      href={githubUrl}
      target="_blank"
      rel="noreferrer"
      className="pf-panel block rounded-xl p-3 transition-colors hover:border-teal-700/40"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-slate-100">{project.name}</p>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${style}`}>{project.difficulty}</span>
      </div>
      <p className="mt-1 text-xs text-slate-400">{project.description}</p>
      <p className="mt-1.5 text-xs text-teal-300">{project.whyRelevant}</p>
      <p className="mt-1 text-xs text-slate-500">{project.repoPath}</p>
    </a>
  );
}

function SkillPersonalizeModal({ skill, onClose }) {
  const [currentLevel, setCurrentLevel] = useState(LEVEL_OPTIONS[0]);
  const [timelineMonths, setTimelineMonths] = useState("3 months");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [progress, setProgress] = useState({ completed: [], lastActiveDate: null, streak: 0 });
  const [projectRecs, setProjectRecs] = useState({});
  const [briefModal, setBriefModal] = useState({ open: false, loading: false, brief: null, error: "" });

  const roadmapId = skill?.id ? `skill_${skill.id}` : null;
  const totalPhases = result?.phases?.length || 0;
  const completedCount = progress.completed.length;
  const progressPercent = totalPhases > 0 ? Math.round((completedCount / totalPhases) * 100) : 0;

  useEffect(() => {
    if (!skill) return;

    const stored = readStorage(STORAGE_KEYS.SKILL_PERSONALIZATIONS, {});
    const existing = stored[skill.id]?.data || null;
    setResult(existing);
    setCurrentLevel(LEVEL_OPTIONS[0]);
    setTimelineMonths("3 months");
    setNotes("");
    setError("");
    setCopyStatus("");
    setProjectRecs({});

    if (roadmapId) {
      const storedProgress = getProgress(roadmapId);
      setProgress(storedProgress);

      const hydrated = {};
      for (const phaseIndex of storedProgress.completed) {
        const cached = getCachedRecs(roadmapId, phaseIndex);
        if (cached) {
          hydrated[phaseIndex] = { loading: false, projects: cached, error: "" };
        }
      }
      if (Object.keys(hydrated).length > 0) {
        setProjectRecs(hydrated);
      }
    }
  }, [skill]);

  if (!skill) return null;

  async function handleGenerate(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setCopyStatus("");

    try {
      const output = await generatePersonalizedSkillRoadmap({
        skillName: skill.name,
        baseRoadmap: skill,
        currentLevel,
        timelineMonths,
        notes,
      });

      setResult(output);
      upsertRecordMap(STORAGE_KEYS.SKILL_PERSONALIZATIONS, skill.id, output);

      trackRoadmapCreated({
        roadmapId,
        title: skill.name,
        totalPhases: output.phases?.length || 0,
        context: skill.name,
      });

      // Reset progress for fresh generation
      setProgress({ completed: [], lastActiveDate: null, streak: 0 });
      setProjectRecs({});
    } catch (err) {
      setError(err.message || "Could not personalize this roadmap right now.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(formatSkillOutput(skill, result));
      setCopyStatus("Copied to clipboard.");
    } catch {
      setCopyStatus("Copy failed. Please retry.");
    }
  }

  function handleExport() {
    if (!result) return;
    const text = formatSkillOutput(skill, result);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `pathforge-${skill.id}-roadmap.txt`;
    anchor.click();
    URL.revokeObjectURL(href);
  }

  async function fetchRecs(phaseIndex, phaseName) {
    if (!roadmapId) return;
    const cached = getCachedRecs(roadmapId, phaseIndex);
    if (cached) {
      setProjectRecs((prev) => ({ ...prev, [phaseIndex]: { loading: false, projects: cached, error: "" } }));
      return;
    }

    setProjectRecs((prev) => ({ ...prev, [phaseIndex]: { loading: true, projects: [], error: "" } }));
    try {
      const recs = await generateProjectRecommendations({
        milestoneTopic: phaseName,
        phaseIndex,
        totalPhases,
        roadmapTitle: skill.name,
      });
      setCachedRecs(roadmapId, phaseIndex, recs);
      setProjectRecs((prev) => ({ ...prev, [phaseIndex]: { loading: false, projects: recs, error: "" } }));
    } catch (err) {
      setProjectRecs((prev) => ({ ...prev, [phaseIndex]: { loading: false, projects: [], error: err.message } }));
    }
  }

  function handleToggle(phaseIndex, phaseName) {
    if (!roadmapId) return;
    const { updated, isNowComplete } = toggleMilestone(roadmapId, phaseIndex);
    setProgress(updated);
    if (isNowComplete) {
      trackMilestoneCompleted({ roadmapId, phaseIndex, phaseName });
      fetchRecs(phaseIndex, phaseName);
    }
  }

  async function handleGenerateBrief() {
    const completedPhaseNames = progress.completed
      .map((i) => result.phases[i]?.phase)
      .filter(Boolean);

    setBriefModal({ open: true, loading: true, brief: null, error: "" });
    try {
      const brief = await generateProjectBrief({
        roadmapTitle: skill.name,
        completedPhaseNames,
        targetGoal: "Internship",
      });
      setBriefModal({ open: true, loading: false, brief, error: "" });
    } catch (err) {
      setBriefModal({ open: true, loading: false, brief: null, error: err.message || "Could not generate brief." });
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6"
      >
        <motion.section
          initial={{ opacity: 0, y: 16, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.99 }}
          className="pf-panel pf-scroll max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-6"
        >
          <div className="mb-5 flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Personalize Skill Roadmap</p>
              <h3 className="mt-2 text-xl font-semibold text-slate-100">{skill.name}</h3>
              <p className="mt-1 text-sm text-slate-400">{skill.summary}</p>
            </div>
            <button onClick={onClose} type="button" className="pf-button rounded-lg px-3 py-1.5 text-sm">
              Close
            </button>
          </div>

          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-200">Current level</label>
                <select
                  value={currentLevel}
                  onChange={(event) => setCurrentLevel(event.target.value)}
                  className="pf-input w-full rounded-lg px-3 py-2 text-sm"
                >
                  {LEVEL_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-200">Timeline</label>
                <input
                  value={timelineMonths}
                  onChange={(event) => setTimelineMonths(event.target.value)}
                  placeholder="Example: 4 months"
                  className="pf-input w-full rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-200">Any constraints or notes?</label>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={3}
                className="pf-input w-full rounded-lg px-3 py-2 text-sm"
                placeholder="Example: Need to focus on placement prep + semester workload."
              />
            </div>

            {error && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="pf-button-accent w-full rounded-lg px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Personalizing roadmap..." : "Personalize this roadmap"}
            </button>
          </form>

          {loading && <div className="mt-4"><LoadingState message="Gemini is tailoring this roadmap for your pace..." /></div>}

          {result && !loading && (
            <div className="mt-6 space-y-4">
              {/* Result header */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Personalized Roadmap</h4>
                <div className="flex gap-2">
                  <button type="button" onClick={handleCopy} className="pf-button rounded-lg px-3 py-1.5 text-xs">Copy</button>
                  <button type="button" onClick={handleExport} className="pf-button rounded-lg px-3 py-1.5 text-xs">Export</button>
                </div>
              </div>

              {copyStatus && <p className="text-xs text-teal-200">{copyStatus}</p>}

              {/* Progress bar */}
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

              <section className="pf-panel rounded-xl p-4">
                <p className="text-sm leading-relaxed text-slate-200">{result.summary}</p>
              </section>

              {/* Phases with checkboxes */}
              <section className="space-y-3">
                {(result.phases || []).map((phase, index) => {
                  const isComplete = progress.completed.includes(index);
                  const recs = projectRecs[index];

                  return (
                    <article
                      key={`${phase.phase}-${index}`}
                      className={`pf-panel rounded-xl p-4 transition-colors ${isComplete ? "border-teal-700/40" : ""}`}
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggle(index, phase.phase)}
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

                      <p className="mt-1 text-xs text-slate-400">{phase.duration}</p>

                      <div className="mt-3">
                        <p className="text-xs uppercase tracking-wide text-slate-500">What to learn</p>
                        <ul className="mt-1 space-y-1 text-sm text-slate-300">
                          {(phase.whatToLearn || []).map((item, itemIndex) => (
                            <li key={`${item}-${itemIndex}`}>&#8226; {item}</li>
                          ))}
                        </ul>
                      </div>

                      <p className="mt-3 text-sm text-slate-300">Milestone: {phase.milestone}</p>

                      <div className="mt-3 space-y-1">
                        {(phase.resources || []).map((resource, resourceIndex) => (
                          <a
                            key={`${resource.url}-${resourceIndex}`}
                            href={resource.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block text-xs text-teal-200 hover:text-teal-100"
                          >
                            {resource.title}
                          </a>
                        ))}
                      </div>

                      {/* Project recs — unlocked on completion */}
                      {isComplete && recs && (
                        <div className="mt-4 border-t border-slate-800/60 pt-3">
                          <p className="text-xs uppercase tracking-wide text-slate-500">Open Source Projects to Explore</p>
                          {recs.loading && (
                            <p className="mt-2 animate-pulse text-xs text-slate-400">Finding relevant projects...</p>
                          )}
                          {recs.error && <p className="mt-2 text-xs text-rose-300">{recs.error}</p>}
                          {!recs.loading && recs.projects.length > 0 && (
                            <div className="mt-2 grid gap-2 sm:grid-cols-3">
                              {recs.projects.map((project, i) => (
                                <ProjectRecCard key={`${project.repoPath}-${i}`} project={project} />
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </section>

              {/* PRD button */}
              {completedCount >= 3 && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={handleGenerateBrief}
                    className="pf-button-accent rounded-xl px-5 py-2.5 text-sm font-semibold"
                  >
                    Generate Project Brief
                  </button>
                </div>
              )}

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Weekly Plan</p>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {(result.weeklyPlan || []).map((item, index) => (
                    <li key={`${item}-${index}`}>&#8226; {item}</li>
                  ))}
                </ul>
              </section>

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Focus Advice</p>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {(result.focusAdvice || []).map((item, index) => (
                    <li key={`${item}-${index}`}>&#8226; {item}</li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </motion.section>
      </motion.div>

      {briefModal.open && (
        <ProjectBriefModal
          loading={briefModal.loading}
          brief={briefModal.brief}
          error={briefModal.error}
          onClose={() => setBriefModal({ open: false, loading: false, brief: null, error: "" })}
        />
      )}
    </AnimatePresence>
  );
}

export default SkillPersonalizeModal;
