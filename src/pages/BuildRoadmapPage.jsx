import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import StepProgress from "../components/StepProgress";
import LoadingState from "../components/LoadingState";
import RoadmapResultPanel from "../components/RoadmapResultPanel";
import { generateCustomRoadmap } from "../lib/gemini";
import { STORAGE_KEYS, readStorage, upsertRecordMap } from "../lib/storage";
import { trackRoadmapCreated } from "../lib/analytics";

const INTEREST_TAGS = ["Web", "ML", "Mobile", "Core", "Research", "Startups", "Placements", "GATE", "MBA"];
const GOAL_OPTIONS = ["Internship", "Placement", "Personal Project", "Hackathon", "Higher Studies", "Startup"];
const TOTAL_STEPS = 4;

const INITIAL_FORM = {
  interests: [],
  currentSkills: "",
  studyYear: "2nd Year",
  targetGoal: "Internship",
  timelineMonths: "6",
  extraNotes: "",
};

function BuildRoadmapPage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [roadmap, setRoadmap] = useState(null);
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => {
    const stored = readStorage(STORAGE_KEYS.CUSTOM_ROADMAPS, {});
    if (stored.latest?.data) {
      setRoadmap(stored.latest.data);
    }
  }, []);

  function toggleInterest(interest) {
    setForm((current) => {
      const exists = current.interests.includes(interest);
      return {
        ...current,
        interests: exists ? current.interests.filter((item) => item !== interest) : [...current.interests, interest],
      };
    });
  }

  function moveForward() {
    setError("");

    if (step === 1 && form.interests.length === 0) {
      setError("Select at least one interest to continue.");
      return;
    }

    if (step === 2 && !form.currentSkills.trim()) {
      setError("Add your current skills so Gemini can personalize accurately.");
      return;
    }

    if (step === 3) {
      if (!form.targetGoal.trim()) {
        setError("Select a target goal.");
        return;
      }

      const timeline = Number(form.timelineMonths);
      if (Number.isNaN(timeline) || timeline <= 0) {
        setError("Timeline must be a valid number of months.");
        return;
      }
    }

    setStep((current) => Math.min(TOTAL_STEPS, current + 1));
  }

  function moveBackward() {
    setError("");
    setStep((current) => Math.max(1, current - 1));
  }

  async function handleGenerateRoadmap() {
    setLoading(true);
    setError("");
    setCopyStatus("");

    try {
      const output = await generateCustomRoadmap({
        interests: form.interests,
        currentSkills: form.currentSkills,
        studyYear: form.studyYear,
        targetGoal: form.targetGoal,
        timelineMonths: `${form.timelineMonths} months`,
        extraNotes: form.extraNotes,
      });

      const roadmapId = `custom_${Date.now()}`;
      const decorated = {
        ...output,
        targetGoal: form.targetGoal,
        id: roadmapId,
      };

      setRoadmap(decorated);
      upsertRecordMap(STORAGE_KEYS.CUSTOM_ROADMAPS, "latest", decorated);

      trackRoadmapCreated({
        roadmapId,
        title: output.roadmapTitle,
        totalPhases: output.phases?.length || 0,
        context: form.targetGoal,
      });
    } catch (err) {
      setError(err.message || "Could not generate roadmap right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="pf-panel rounded-3xl p-6">
        <p className="text-xs uppercase tracking-wide text-slate-500">Build My Roadmap</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-100">Create a roadmap around your reality, not generic advice</h1>
        <p className="mt-2 text-sm text-slate-400">
          Fill this 4-step form and generate a personalized, phase-based roadmap you can actually execute.
        </p>
      </section>

      <section className="pf-panel rounded-3xl p-6">
        <StepProgress currentStep={step} totalSteps={TOTAL_STEPS} />

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.22 }}
            className="mt-6"
          >
            {step === 1 && (
              <div>
                <h2 className="text-lg font-semibold text-slate-100">What are you interested in?</h2>
                <p className="mt-1 text-sm text-slate-400">Select all that apply.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {INTEREST_TAGS.map((tag) => {
                    const active = form.interests.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        className={`rounded-full border px-3 py-1.5 text-sm transition ${
                          active
                            ? "border-teal-600/70 bg-teal-400/10 text-teal-100"
                            : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-100">Where are you right now?</h2>
                  <p className="mt-1 text-sm text-slate-400">Add your current skills and year of study.</p>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-200">Current skills</label>
                  <textarea
                    value={form.currentSkills}
                    onChange={(event) => setForm((current) => ({ ...current, currentSkills: event.target.value }))}
                    rows={4}
                    className="pf-input w-full rounded-lg px-3 py-2 text-sm"
                    placeholder="Example: C++, basic React, SQL, solved 80 DSA problems"
                  />
                </div>

                <div className="max-w-xs">
                  <label className="mb-1.5 block text-sm font-medium text-slate-200">Year of study</label>
                  <select
                    value={form.studyYear}
                    onChange={(event) => setForm((current) => ({ ...current, studyYear: event.target.value }))}
                    className="pf-input w-full rounded-lg px-3 py-2 text-sm"
                  >
                    <option>1st Year</option>
                    <option>2nd Year</option>
                    <option>3rd Year</option>
                    <option>4th Year</option>
                  </select>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-100">What is your goal and timeline?</h2>
                  <p className="mt-1 text-sm text-slate-400">This helps prioritize the right sequence.</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-200">Target goal</label>
                    <select
                      value={form.targetGoal}
                      onChange={(event) => setForm((current) => ({ ...current, targetGoal: event.target.value }))}
                      className="pf-input w-full rounded-lg px-3 py-2 text-sm"
                    >
                      {GOAL_OPTIONS.map((goal) => (
                        <option key={goal} value={goal}>
                          {goal}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-200">Timeline (months)</label>
                    <input
                      type="number"
                      min={1}
                      value={form.timelineMonths}
                      onChange={(event) => setForm((current) => ({ ...current, timelineMonths: event.target.value }))}
                      className="pf-input w-full rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-100">Anything else on your mind?</h2>
                  <p className="mt-1 text-sm text-slate-400">Share constraints, doubts, or priorities.</p>
                </div>

                <textarea
                  value={form.extraNotes}
                  onChange={(event) => setForm((current) => ({ ...current, extraNotes: event.target.value }))}
                  rows={5}
                  placeholder="Example: I can only study on weekends and I have internship applications in 3 months."
                  className="pf-input w-full rounded-lg px-3 py-2 text-sm"
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {error && <p className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{error}</p>}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={moveBackward}
            disabled={step === 1 || loading}
            className="pf-button rounded-lg px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            Back
          </button>

          {step < TOTAL_STEPS ? (
            <button type="button" onClick={moveForward} className="pf-button-accent rounded-lg px-4 py-2 text-sm font-semibold">
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGenerateRoadmap}
              disabled={loading}
              className="pf-button-accent rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Generating roadmap..." : "Generate My Roadmap"}
            </button>
          )}
        </div>
      </section>

      {loading && <LoadingState message="Gemini is crafting your phase-wise roadmap..." />}
      {copyStatus && <p className="text-sm text-teal-200">{copyStatus}</p>}

      <RoadmapResultPanel roadmap={roadmap} roadmapId={roadmap?.id} onCopyStatus={setCopyStatus} />
    </div>
  );
}

export default BuildRoadmapPage;