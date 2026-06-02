import { useEffect, useState } from "react";
import { downloadRoadmapPdf } from "../lib/pdf";
import { getProgress, toggleMilestone, getCachedRecs, setCachedRecs } from "../lib/storage";
import { generateProjectRecommendations, generateProjectBrief } from "../lib/gemini";
import { trackMilestoneCompleted } from "../lib/analytics";
import ProjectBriefModal from "./ProjectBriefModal";

const DIFFICULTY_STYLES = {
  Beginner: "border-emerald-700/50 bg-emerald-400/10 text-emerald-300",
  Intermediate: "border-amber-700/50 bg-amber-400/10 text-amber-300",
  Advanced: "border-rose-700/50 bg-rose-400/10 text-rose-300",
};

function formatRoadmapForCopy(roadmap) {
  const phases = (roadmap.phases || [])
    .map((phase, index) => {
      const priorities = (phase.priorities || []).join(" | ");
      const projects = (phase.projectSuggestions || []).join(" | ");
      const resources = (phase.resources || []).map((item) => `${item.title}: ${item.url}`).join("; ");

      return [
        `${index + 1}. ${phase.phase} (${phase.duration})`,
        `Priorities: ${priorities}`,
        `Projects: ${projects}`,
        `Resources: ${resources}`,
        `Weekly Time: ${phase.weeklyHoursSuggestion}`,
      ].join("\n");
    })
    .join("\n\n");

  return [
    `PathForge - ${roadmap.roadmapTitle || "Custom Roadmap"}`,
    "",
    roadmap.overview || "",
    "",
    phases,
    "",
    "Skill Priority Order:",
    ...(roadmap.skillPriorityOrder || []).map((item, index) => `${index + 1}. ${item}`),
    "",
    "Weekly Rhythm:",
    ...(roadmap.weeklyRhythm || []).map((item, index) => `${index + 1}. ${item}`),
    "",
    "Checkpoint Questions:",
    ...(roadmap.checkpointQuestions || []).map((item, index) => `${index + 1}. ${item}`),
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

function RoadmapResultPanel({ roadmap, roadmapId, onCopyStatus }) {
  const [progress, setProgress] = useState({ completed: [], lastActiveDate: null, streak: 0 });
  const [projectRecs, setProjectRecs] = useState({});
  const [briefModal, setBriefModal] = useState({ open: false, loading: false, brief: null, error: "" });

  const totalPhases = roadmap?.phases?.length || 0;
  const completedCount = progress.completed.length;
  const progressPercent = totalPhases > 0 ? Math.round((completedCount / totalPhases) * 100) : 0;

  useEffect(() => {
    if (!roadmapId) return;

    const stored = getProgress(roadmapId);
    setProgress(stored);

    // Hydrate cached recs for already-completed phases
    const hydrated = {};
    for (const phaseIndex of stored.completed) {
      const cached = getCachedRecs(roadmapId, phaseIndex);
      if (cached) {
        hydrated[phaseIndex] = { loading: false, projects: cached, error: "" };
      }
    }
    if (Object.keys(hydrated).length > 0) {
      setProjectRecs(hydrated);
    }
  }, [roadmapId]);

  if (!roadmap) {
    return null;
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(formatRoadmapForCopy(roadmap));
      onCopyStatus?.("Copied roadmap to clipboard.");
    } catch {
      onCopyStatus?.("Copy failed. Please retry.");
    }
  }

  async function fetchRecs(phaseIndex, phaseName) {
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
        roadmapTitle: roadmap.roadmapTitle,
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
      .map((i) => roadmap.phases[i]?.phase)
      .filter(Boolean);

    setBriefModal({ open: true, loading: true, brief: null, error: "" });

    try {
      const brief = await generateProjectBrief({
        roadmapTitle: roadmap.roadmapTitle,
        completedPhaseNames,
        targetGoal: roadmap.targetGoal,
      });
      setBriefModal({ open: true, loading: false, brief, error: "" });
    } catch (err) {
      setBriefModal({ open: true, loading: false, brief: null, error: err.message || "Could not generate brief." });
    }
  }

  return (
    <section className="mt-8 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Generated Roadmap</p>
          <h3 className="mt-1 text-lg font-semibold text-slate-100">{roadmap.roadmapTitle}</h3>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handleCopy} className="pf-button rounded-lg px-3 py-1.5 text-xs">
            Copy
          </button>
          <button
            type="button"
            onClick={() => downloadRoadmapPdf(roadmap)}
            className="pf-button rounded-lg px-3 py-1.5 text-xs"
          >
            Download PDF
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="pf-panel rounded-2xl p-4">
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

      {/* Overview */}
      <article className="pf-panel rounded-2xl p-5">
        <p className="text-sm leading-relaxed text-slate-300">{roadmap.overview}</p>
      </article>

      {/* Phases */}
      <div className="space-y-3">
        {(roadmap.phases || []).map((phase, index) => {
          const isComplete = progress.completed.includes(index);
          const recs = projectRecs[index];

          return (
            <article
              key={`${phase.phase}-${index}`}
              className={`pf-panel rounded-2xl p-5 transition-colors ${isComplete ? "border-teal-700/40" : ""}`}
            >
              {/* Phase header with checkbox */}
              <div className="flex flex-wrap items-center gap-3">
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

                <h4 className={`text-base font-semibold ${isComplete ? "text-teal-200" : "text-slate-100"}`}>
                  {phase.phase}
                </h4>
                <span className="rounded-full border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-300">
                  {phase.duration}
                </span>
                {isComplete && (
                  <span className="rounded-full border border-teal-700/40 bg-teal-400/10 px-2 py-0.5 text-xs text-teal-300">
                    Done
                  </span>
                )}
              </div>

              {/* Phase content */}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Skill Priorities</p>
                  <ul className="mt-2 space-y-1 text-sm text-slate-300">
                    {(phase.priorities || []).map((item, itemIndex) => (
                      <li key={`${item}-${itemIndex}`}>&#8226; {item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Project Suggestions</p>
                  <ul className="mt-2 space-y-1 text-sm text-slate-300">
                    {(phase.projectSuggestions || []).map((item, itemIndex) => (
                      <li key={`${item}-${itemIndex}`}>&#8226; {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <p className="mt-4 text-sm text-slate-300">Weekly Time Suggestion: {phase.weeklyHoursSuggestion}</p>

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

              {/* Project recommendations — unlocked on completion */}
              {isComplete && recs && (
                <div className="mt-5 border-t border-slate-800/60 pt-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Open Source Projects to Explore</p>
                  {recs.loading && (
                    <p className="mt-2 animate-pulse text-xs text-slate-400">Finding relevant projects...</p>
                  )}
                  {recs.error && (
                    <p className="mt-2 text-xs text-rose-300">{recs.error}</p>
                  )}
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
      </div>

      {/* PRD button — unlocks after 3 phases */}
      {completedCount >= 3 && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={handleGenerateBrief}
            className="pf-button-accent rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            Generate Project Brief
          </button>
        </div>
      )}

      {/* Bottom three sections */}
      <div className="grid gap-3 sm:grid-cols-3">
        <section className="pf-panel rounded-xl p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Skill Priority Order</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {(roadmap.skillPriorityOrder || []).map((item, index) => (
              <li key={`${item}-${index}`}>{index + 1}. {item}</li>
            ))}
          </ul>
        </section>

        <section className="pf-panel rounded-xl p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Weekly Rhythm</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {(roadmap.weeklyRhythm || []).map((item, index) => (
              <li key={`${item}-${index}`}>&#8226; {item}</li>
            ))}
          </ul>
        </section>

        <section className="pf-panel rounded-xl p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Checkpoint Questions</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {(roadmap.checkpointQuestions || []).map((item, index) => (
              <li key={`${item}-${index}`}>&#8226; {item}</li>
            ))}
          </ul>
        </section>
      </div>

      {briefModal.open && (
        <ProjectBriefModal
          loading={briefModal.loading}
          brief={briefModal.brief}
          error={briefModal.error}
          onClose={() => setBriefModal({ open: false, loading: false, brief: null, error: "" })}
        />
      )}
    </section>
  );
}

export default RoadmapResultPanel;
