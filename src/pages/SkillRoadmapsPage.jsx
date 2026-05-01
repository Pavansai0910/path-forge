import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { SKILL_ROADMAPS } from "../data/skillRoadmaps";
import SkillPersonalizeModal from "../components/SkillPersonalizeModal";

function SkillRoadmapsPage() {
  const [activeSkillId, setActiveSkillId] = useState(SKILL_ROADMAPS[0].id);
  const [personalizeSkill, setPersonalizeSkill] = useState(null);

  const activeSkill = useMemo(
    () => SKILL_ROADMAPS.find((skill) => skill.id === activeSkillId) || SKILL_ROADMAPS[0],
    [activeSkillId]
  );

  return (
    <div className="space-y-6">
      <section className="pf-panel rounded-3xl p-6">
        <p className="text-xs uppercase tracking-wide text-slate-500">Skill Roadmaps</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-100">Choose your direction, then go phase by phase</h1>
        <p className="mt-2 text-sm text-slate-400">
          Click a skill to view a structured roadmap. Personalize it based on your level and timeline whenever needed.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SKILL_ROADMAPS.map((skill) => {
          const active = skill.id === activeSkillId;

          return (
            <motion.button
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              key={skill.id}
              type="button"
              onClick={() => setActiveSkillId(skill.id)}
              className={`pf-panel rounded-2xl p-4 text-left transition ${
                active ? "border-teal-500/50 bg-teal-400/8" : "hover:border-slate-600"
              }`}
            >
              <h3 className="text-sm font-semibold text-slate-100">{skill.name}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{skill.summary}</p>
            </motion.button>
          );
        })}
      </section>

      <section className="pf-panel rounded-3xl p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Selected Skill</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-100">{activeSkill.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => setPersonalizeSkill(activeSkill)}
            className="pf-button-accent rounded-lg px-4 py-2 text-sm font-semibold"
          >
            Personalize this roadmap
          </button>
        </div>

        <div className="space-y-3">
          {activeSkill.phases.map((phase, index) => (
            <article key={`${phase.title}-${index}`} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-100">{phase.title}</h3>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300">
                  {phase.estimatedTime}
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-300">{phase.learn}</p>

              <div className="mt-3 space-y-1">
                {phase.resources.map((resource) => (
                  <a key={resource.url} href={resource.url} target="_blank" rel="noreferrer" className="block text-xs text-teal-200 hover:text-teal-100">
                    {resource.title}
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <SkillPersonalizeModal skill={personalizeSkill} onClose={() => setPersonalizeSkill(null)} />
    </div>
  );
}

export default SkillRoadmapsPage;