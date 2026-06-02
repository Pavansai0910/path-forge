import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LoadingState from "./LoadingState";
import { downloadBriefPdf } from "../lib/pdf";

function CopyButton({ text, label }) {
  const [status, setStatus] = useState("");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied!");
      setTimeout(() => setStatus(""), 2000);
    } catch {
      setStatus("Failed");
    }
  }

  return (
    <button type="button" onClick={handleCopy} className="pf-button rounded-lg px-3 py-1.5 text-xs">
      {status || label}
    </button>
  );
}

function ProjectBriefModal({ loading, brief, error, onClose }) {
  const prd = brief?.prd;
  const readme = brief?.readmeTemplate;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6"
      >
        <motion.section
          initial={{ opacity: 0, y: 16, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.99 }}
          className="pf-panel pf-scroll max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-6"
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Portfolio Project Brief</p>
              <h3 className="mt-1 text-xl font-semibold text-slate-100">
                {prd?.title || "Your Project Brief"}
              </h3>
            </div>
            <button type="button" onClick={onClose} className="pf-button shrink-0 rounded-lg px-3 py-1.5 text-sm">
              Close
            </button>
          </div>

          {loading && <LoadingState message="Gemini is writing your project brief and README..." />}

          {error && !loading && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
              {error}
            </p>
          )}

          {!loading && prd && (
            <div className="space-y-5">
              {/* PRD Section */}
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold uppercase tracking-wide text-slate-300">Product Requirements</p>
                <CopyButton
                  label="Copy PRD"
                  text={[
                    `# ${prd.title}`,
                    "",
                    `## Problem Statement`,
                    prd.problemStatement,
                    "",
                    `## Features`,
                    ...(prd.features || []).map((f) => `- ${f}`),
                    "",
                    `## Tech Stack`,
                    ...(prd.techStack || []).map((t) => `- ${t}`),
                    "",
                    `## Build Steps`,
                    ...(prd.buildSteps || []).map((s, i) => `${i + 1}. ${s}`),
                  ].join("\n")}
                />
              </div>

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Problem Statement</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">{prd.problemStatement}</p>
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <section className="pf-panel rounded-xl p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">MVP Features</p>
                  <ul className="mt-2 space-y-1 text-sm text-slate-300">
                    {(prd.features || []).map((f, i) => (
                      <li key={i}>&#8226; {f}</li>
                    ))}
                  </ul>
                </section>

                <section className="pf-panel rounded-xl p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Tech Stack</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(prd.techStack || []).map((t, i) => (
                      <span
                        key={i}
                        className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </section>
              </div>

              <section className="pf-panel rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Build Steps</p>
                <ol className="mt-2 space-y-1.5 text-sm text-slate-300">
                  {(prd.buildSteps || []).map((step, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="shrink-0 text-teal-400">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {/* README Section */}
              {readme && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold uppercase tracking-wide text-slate-300">README Template</p>
                    <div className="flex gap-2">
                      <CopyButton label="Copy README" text={readme} />
                      <button
                        type="button"
                        onClick={() => downloadBriefPdf(brief)}
                        className="pf-button rounded-lg px-3 py-1.5 text-xs"
                      >
                        Download PDF
                      </button>
                    </div>
                  </div>

                  <section className="pf-panel mt-3 rounded-xl p-4">
                    <pre className="pf-scroll max-h-72 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                      {readme}
                    </pre>
                  </section>
                </div>
              )}
            </div>
          )}
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}

export default ProjectBriefModal;
