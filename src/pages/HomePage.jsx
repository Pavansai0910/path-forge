import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { PROJECT_IDEAS } from "../data/projectIdeas";
import ProjectIdeaCard from "../components/ProjectIdeaCard";
import IdeaPersonalizeModal from "../components/IdeaPersonalizeModal";

function HomePage() {
  const [selectedIdea, setSelectedIdea] = useState(null);
  const curatedIdeas = useMemo(() => PROJECT_IDEAS.slice(0, 8), []);

  return (
    <div className="space-y-10">
      <section className="pf-panel overflow-hidden rounded-3xl p-6 sm:p-10">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">PathForge</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight text-slate-100 sm:text-4xl">
            Figure out what to build. Figure out how to grow.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Curated project ideas and personalized roadmaps for Indian B.Tech students who want clarity, focus, and
            momentum.
          </p>
        </motion.div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Curated Ideas</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-100">Start with a buildable project</h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {curatedIdeas.map((idea) => (
            <ProjectIdeaCard key={idea.id} idea={idea} onPersonalize={setSelectedIdea} />
          ))}
        </div>
      </section>

      <IdeaPersonalizeModal idea={selectedIdea} onClose={() => setSelectedIdea(null)} />
    </div>
  );
}

export default HomePage;