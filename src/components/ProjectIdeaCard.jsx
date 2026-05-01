import { motion } from "framer-motion";

const domainStyles = {
  "Web Dev": "bg-sky-400/10 text-sky-200 border-sky-500/30",
  ML: "bg-emerald-400/10 text-emerald-200 border-emerald-500/30",
  App: "bg-amber-400/10 text-amber-200 border-amber-500/30",
  Core: "bg-violet-400/10 text-violet-200 border-violet-500/30",
};

const difficultyStyles = {
  Beginner: "text-emerald-200 bg-emerald-400/10 border-emerald-500/30",
  Intermediate: "text-amber-100 bg-amber-400/10 border-amber-500/30",
  Advanced: "text-rose-100 bg-rose-500/10 border-rose-500/30",
};

function ProjectIdeaCard({ idea, onPersonalize }) {
  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="pf-panel flex h-full flex-col justify-between rounded-2xl p-5"
    >
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${domainStyles[idea.domain] || "border-slate-700 bg-slate-800 text-slate-200"}`}
          >
            {idea.domain}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
              difficultyStyles[idea.difficulty] || "border-slate-700 bg-slate-800 text-slate-200"
            }`}
          >
            {idea.difficulty}
          </span>
        </div>

        <h3 className="text-base font-semibold leading-snug text-slate-100">{idea.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{idea.description}</p>
      </div>

      <button
        type="button"
        onClick={() => onPersonalize(idea)}
        className="pf-button-accent mt-6 rounded-xl px-4 py-2 text-sm font-semibold"
      >
        Personalize This
      </button>
    </motion.article>
  );
}

export default ProjectIdeaCard;