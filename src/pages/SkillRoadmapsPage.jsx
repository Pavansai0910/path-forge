import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { SKILL_ROADMAPS } from "../data/skillRoadmaps";
import SkillPersonalizeModal from "../components/SkillPersonalizeModal";
import ProjectBriefModal from "../components/ProjectBriefModal";
import StepProgress from "../components/StepProgress";
import { generateProjectRecommendations, generateProjectBrief } from "../lib/gemini";
import { readStorage, writeStorage } from "../lib/storage";
import { trackPfRoadmapStarted, trackPfMilestoneCompleted } from "../lib/analytics";

const DIFFICULTY_STYLES = {
  Beginner: "border-emerald-700/50 bg-emerald-400/10 text-emerald-300",
  Intermediate: "border-amber-700/50 bg-amber-400/10 text-amber-300",
  Advanced: "border-rose-700/50 bg-rose-400/10 text-rose-300",
};

function ProjectRecSkeleton() {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="pf-panel animate-pulse rounded-xl p-3">
          <div className="mb-2 h-3 w-3/4 rounded bg-slate-700" />
          <div className="h-2 w-full rounded bg-slate-800" />
          <div className="mt-1 h-2 w-5/6 rounded bg-slate-800" />
          <div className="mt-2 h-2 w-1/3 rounded bg-slate-700" />
        </div>
      ))}
    </div>
  );
}

function ProjectRecCard({ project }) {
  const style = DIFFICULTY_STYLES[project.difficulty] || DIFFICULTY_STYLES.Intermediate;
  const githubUrl = project.repoPath
    ? `https://github.com/${project.repoPath}`
    : `https://github.com/search?q=${encodeURIComponent(project.name)}&type=repositories`;

  return (
    <a
      href={githubUrl}
      target="_blank"
      rel="noreferrer"
      className="pf-panel block rounded-xl p-3 transition-colors hover:border-teal-700/40"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-slate-100 leading-snug">{project.name}</p>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${style}`}>
          {project.difficulty}
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-400">{project.description}</p>
      {project.whyRelevant && (
        <p className="mt-1.5 text-xs text-teal-300">{project.whyRelevant}</p>
      )}
      {project.repoPath && (
        <p className="mt-1 text-xs text-slate-600">{project.repoPath}</p>
      )}
    </a>
  );
}

function SkillRoadmapsPage() {
  const [activeSkillId, setActiveSkillId] = useState(SKILL_ROADMAPS[0].id);
  const [personalizeSkill, setPersonalizeSkill] = useState(null);
  const [completedPhases, setCompletedPhases] = useState([]);
  const [projectRecs, setProjectRecs] = useState({});
  const [briefModal, setBriefModal] = useState({ open: false, loading: false, brief: null, error: "" });

  const activeSkill = useMemo(
    () => SKILL_ROADMAPS.find((s) => s.id === activeSkillId) || SKILL_ROADMAPS[0],
    [activeSkillId]
  );

  const totalPhases = activeSkill.phases.length;
  const completedCount = completedPhases.length;
  const allDone = completedCount === totalPhases && totalPhases > 0;

  // Load persisted progress when active skill changes
  useEffect(() => {
    const stored = readStorage(`pf_progress_${activeSkillId}`, []);
    setCompletedPhases(stored);

    // Hydrate cached recs for already-completed phases
    const hydrated = {};
    for (const phaseIndex of stored) {
      const cached = readStorage(`pf_projects_${activeSkillId}_${phaseIndex}`, null);
      if (cached) {
        hydrated[phaseIndex] = { loading: false, projects: cached };
      }
    }
    setProjectRecs(hydrated);
  }, [activeSkillId]);

  function handleSelectSkill(skillId) {
    setActiveSkillId(skillId);
  }

  async function fetchProjectRecs(phaseIndex, phaseLearn) {
    const cacheKey = `pf_projects_${activeSkillId}_${phaseIndex}`;
    const cached = readStorage(cacheKey, null);
    if (cached) {
      setProjectRecs((prev) => ({ ...prev, [phaseIndex]: { loading: false, projects: cached } }));
      return;
    }

    setProjectRecs((prev) => ({ ...prev, [phaseIndex]: { loading: true, projects: [] } }));

    try {
      const recs = await generateProjectRecommendations({
        milestoneTopic: phaseLearn,
        phaseIndex,
        totalPhases,
        roadmapTitle: activeSkill.name,
      });
      writeStorage(cacheKey, recs);
      setProjectRecs((prev) => ({ ...prev, [phaseIndex]: { loading: false, projects: recs } }));
    } catch {
      setProjectRecs((prev) => ({ ...prev, [phaseIndex]: { loading: false, projects: [] } }));
    }
  }

  function handleTogglePhase(phaseIndex, phase) {
    const isNowComplete = !completedPhases.includes(phaseIndex);

    const updated = isNowComplete
      ? [...completedPhases, phaseIndex]
      : completedPhases.filter((i) => i !== phaseIndex);

    setCompletedPhases(updated);
    writeStorage(`pf_progress_${activeSkillId}`, updated);

    if (isNowComplete) {
      // Track roadmap started on first phase completion
      if (updated.length === 1) {
        trackPfRoadmapStarted({ skillId: activeSkillId, skillName: activeSkill.name });
      }
      trackPfMilestoneCompleted({
        skillId: activeSkillId,
        phaseIndex,
        phaseTitle: phase.title,
      });
      fetchProjectRecs(phaseIndex, phase.learn);
    }
  }

  function handleResetProgress() {
    setCompletedPhases([]);
    setProjectRecs({});
    writeStorage(`pf_progress_${activeSkillId}`, []);
  }

  async function handleGenerateBrief() {
    const completedTopics = completedPhases.map((i) => activeSkill.phases[i]?.learn).filter(Boolean);

    setBriefModal({ open: true, loading: true, brief: null, error: "" });

    try {
      const brief = await generateProjectBrief({
        roadmapTitle: activeSkill.name,
        completedPhaseNames: completedTopics,
        targetGoal: "Internship",
      });
      setBriefModal({ open: true, loading: false, brief, error: "" });
    } catch (err) {
      setBriefModal({ open: true, loading: false, brief: null, error: err.message || "Could not generate brief." });
    }
  }

  return (
    <div className="space-y-6">
      <section className="pf-panel rounded-3xl p-6">
        <p className="text-xs uppercase tracking-wide text-slate-500">Skill Roadmaps</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-100">
          Choose your direction, then go phase by phase
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Click a skill to view a structured roadmap. Personalize it based on your level and timeline whenever needed.
        </p>
      </section>

      {/* Skill selector grid */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SKILL_ROADMAPS.map((skill) => {
          const active = skill.id === activeSkillId;
          const saved = readStorage(`pf_progress_${skill.id}`, []);
          const pct = skill.phases.length > 0
            ? Math.round((saved.length / skill.phases.length) * 100)
            : 0;

          return (
            <motion.button
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              key={skill.id}
              type="button"
              onClick={() => handleSelectSkill(skill.id)}
              className={`pf-panel rounded-2xl p-4 text-left transition ${
                active ? "border-teal-500/50 bg-teal-400/8" : "hover:border-slate-600"
              }`}
            >
              <h3 className="text-sm font-semibold text-slate-100">{skill.name}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{skill.summary}</p>
              {pct > 0 && (
                <div className="mt-3">
                  <div className="h-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-teal-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-teal-400">{pct}% done</p>
                </div>
              )}
            </motion.button>
          );
        })}
      </section>

      {/* Active roadmap panel */}
      <section className="pf-panel rounded-3xl p-6">
        {/* Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Selected Skill</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-100">{activeSkill.name}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {completedCount >= 2 && (
              <button
                type="button"
                onClick={handleGenerateBrief}
                className="pf-button-accent rounded-lg px-4 py-2 text-sm font-semibold"
              >
                Generate Project Brief
              </button>
            )}
            <button
              type="button"
              onClick={() => setPersonalizeSkill(activeSkill)}
              className="pf-button rounded-lg px-4 py-2 text-sm font-semibold"
            >
              Personalize this roadmap
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-5">
          <StepProgress currentStep={completedCount} totalSteps={totalPhases} />
        </div>

        {/* Congratulations banner */}
        {allDone && (
          <div className="mb-5 rounded-xl border border-teal-600/40 bg-teal-400/10 px-4 py-3 text-sm text-teal-200">
            Roadmap complete! Ready to build something?
          </div>
        )}

        {/* Phase cards */}
        <div className="space-y-3">
          {activeSkill.phases.map((phase, index) => {
            const isComplete = completedPhases.includes(index);
            const recs = projectRecs[index];

            return (
              <article
                key={`${phase.title}-${index}`}
                className={`rounded-xl border p-4 transition-colors ${
                  isComplete
                    ? "border-teal-700/40 bg-teal-400/5"
                    : "border-slate-800 bg-slate-900/60"
                }`}
              >
                {/* Phase header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleTogglePhase(index, phase)}
                      aria-label={isComplete ? "Mark incomplete" : "Mark complete"}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                        isComplete
                          ? "border-teal-500 bg-teal-500/20 text-teal-300"
                          : "border-slate-600 bg-transparent hover:border-slate-400"
                      }`}
                    >
                      {isComplete && (
                        <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                          <path
                            d="M1 4L3.5 6.5L9 1"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </button>
                    <h3 className={`text-sm font-semibold ${isComplete ? "text-teal-200" : "text-slate-100"}`}>
                      {phase.title}
                    </h3>
                    {isComplete && (
                      <span className="rounded-full border border-teal-700/40 bg-teal-400/10 px-2 py-0.5 text-xs text-teal-300">
                        Done
                      </span>
                    )}
                  </div>
                  <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300">
                    {phase.estimatedTime}
                  </span>
                </div>

                <p className="mt-2 pl-8 text-sm text-slate-300">{phase.learn}</p>

                <div className="mt-3 space-y-1 pl-8">
                  {phase.resources.map((resource) => (
                    <a
                      key={resource.url}
                      href={resource.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-xs text-teal-200 hover:text-teal-100"
                    >
                      {resource.title}
                    </a>
                  ))}
                </div>

                {/* Project recs — unlocked when phase is complete */}
                {isComplete && (
                  <div className="mt-4 border-t border-slate-800/60 pt-3 pl-8">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Projects to try</p>
                    <div className="mt-2">
                      {!recs && (
                        <p className="text-xs text-slate-500">Loading recommendations...</p>
                      )}
                      {recs?.loading && <ProjectRecSkeleton />}
                      {recs && !recs.loading && recs.projects.length > 0 && (
                        <div className="grid gap-2 sm:grid-cols-3">
                          {recs.projects.map((project, i) => (
                            <ProjectRecCard key={`${project.repoPath || project.name}-${i}`} project={project} />
                          ))}
                        </div>
                      )}
                      {recs && !recs.loading && recs.projects.length === 0 && (
                        <p className="text-xs text-slate-500">No recommendations available.</p>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Reset button */}
        {completedCount > 0 && (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={handleResetProgress}
              className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
            >
              Reset Progress
            </button>
          </div>
        )}
      </section>

      {/* Modals */}
      <SkillPersonalizeModal skill={personalizeSkill} onClose={() => setPersonalizeSkill(null)} />

      {briefModal.open && (
        <ProjectBriefModal
          loading={briefModal.loading}
          brief={briefModal.brief}
          error={briefModal.error}
          onClose={() => setBriefModal({ open: false, loading: false, brief: null, error: "" })}
        />
      )}
    </div>
  );
}

export default SkillRoadmapsPage;
