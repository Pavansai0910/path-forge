import { downloadRoadmapPdf } from "../lib/pdf";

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

function RoadmapResultPanel({ roadmap, onCopyStatus }) {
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

  return (
    <section className="mt-8 space-y-4">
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

      <article className="pf-panel rounded-2xl p-5">
        <p className="text-sm leading-relaxed text-slate-300">{roadmap.overview}</p>
      </article>

      <div className="space-y-3">
        {(roadmap.phases || []).map((phase, index) => (
          <article key={`${phase.phase}-${index}`} className="pf-panel rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-base font-semibold text-slate-100">{phase.phase}</h4>
              <span className="rounded-full border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-300">
                {phase.duration}
              </span>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Skill Priorities</p>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {(phase.priorities || []).map((item, itemIndex) => (
                    <li key={`${item}-${itemIndex}`}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Project Suggestions</p>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {(phase.projectSuggestions || []).map((item, itemIndex) => (
                    <li key={`${item}-${itemIndex}`}>• {item}</li>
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
          </article>
        ))}
      </div>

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
              <li key={`${item}-${index}`}>• {item}</li>
            ))}
          </ul>
        </section>

        <section className="pf-panel rounded-xl p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Checkpoint Questions</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {(roadmap.checkpointQuestions || []).map((item, index) => (
              <li key={`${item}-${index}`}>• {item}</li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}

export default RoadmapResultPanel;