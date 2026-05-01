import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LoadingState from "./LoadingState";
import { generatePersonalizedSkillRoadmap } from "../lib/gemini";
import { STORAGE_KEYS, readStorage, upsertRecordMap } from "../lib/storage";

const LEVEL_OPTIONS = ["Beginner", "Intermediate", "Advanced"];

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

function SkillPersonalizeModal({ skill, onClose }) {
  const [currentLevel, setCurrentLevel] = useState(LEVEL_OPTIONS[0]);
  const [timelineMonths, setTimelineMonths] = useState("3 months");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => {
    if (!skill) {
      return;
    }

    const stored = readStorage(STORAGE_KEYS.SKILL_PERSONALIZATIONS, {});
    setResult(stored[skill.id]?.data || null);
    setCurrentLevel(LEVEL_OPTIONS[0]);
    setTimelineMonths("3 months");
    setNotes("");
    setError("");
    setCopyStatus("");
  }, [skill]);

  if (!skill) {
    return null;
  }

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
    } catch (err) {
      setError(err.message || "Could not personalize this roadmap right now.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result) {
      return;
    }

    try {
      await navigator.clipboard.writeText(formatSkillOutput(skill, result));
      setCopyStatus("Copied to clipboard.");
    } catch {
      setCopyStatus("Copy failed. Please retry.");
    }
  }

  function handleExport() {
    if (!result) {
      return;
    }

    const text = formatSkillOutput(skill, result);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = href;
    anchor.download = `pathforge-${skill.id}-roadmap.txt`;
    anchor.click();

    URL.revokeObjectURL(href);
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
                    <option key={option} value={option}>
                      {option}
                    </option>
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Personalized Roadmap</h4>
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

              <section className="pf-panel rounded-xl p-4">
                <p className="text-sm leading-relaxed text-slate-200">{result.summary}</p>
              </section>

              <section className="space-y-3">
                {(result.phases || []).map((phase, index) => (
                  <article key={`${phase.phase}-${index}`} className="pf-panel rounded-xl p-4">
                    <p className="text-sm font-semibold text-slate-100">{phase.phase}</p>
                    <p className="mt-1 text-xs text-slate-400">{phase.duration}</p>

                    <div className="mt-3">
                      <p className="text-xs uppercase tracking-wide text-slate-500">What to learn</p>
                      <ul className="mt-1 space-y-1 text-sm text-slate-300">
                        {(phase.whatToLearn || []).map((item, itemIndex) => (
                          <li key={`${item}-${itemIndex}`}>• {item}</li>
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
                  </article>
                ))}
              </section>

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Weekly Plan</p>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {(result.weeklyPlan || []).map((item, index) => (
                    <li key={`${item}-${index}`}>• {item}</li>
                  ))}
                </ul>
              </section>

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Focus Advice</p>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {(result.focusAdvice || []).map((item, index) => (
                    <li key={`${item}-${index}`}>• {item}</li>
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

export default SkillPersonalizeModal;