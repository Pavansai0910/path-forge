import { useMemo, useState } from "react";
import { DOMAIN_FILTERS, PROJECT_IDEAS } from "../data/projectIdeas";
import ProjectIdeaCard from "../components/ProjectIdeaCard";
import IdeaPersonalizeModal from "../components/IdeaPersonalizeModal";

function ExploreIdeasPage() {
  const [activeDomain, setActiveDomain] = useState("All");
  const [query, setQuery] = useState("");
  const [selectedIdea, setSelectedIdea] = useState(null);

  const filteredIdeas = useMemo(() => {
    return PROJECT_IDEAS.filter((idea) => {
      const matchesDomain = activeDomain === "All" || idea.domain === activeDomain;
      const searchTarget = `${idea.title} ${idea.description}`.toLowerCase();
      const matchesQuery = searchTarget.includes(query.trim().toLowerCase());
      return matchesDomain && matchesQuery;
    });
  }, [activeDomain, query]);

  return (
    <div className="space-y-6">
      <section className="pf-panel rounded-3xl p-6">
        <p className="text-xs uppercase tracking-wide text-slate-500">Explore Ideas</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-100">Pick an idea, then tailor it to you</h1>
        <p className="mt-2 text-sm text-slate-400">Filter by domain, search quickly, and generate your custom project plan with Gemini.</p>

        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search ideas"
            className="pf-input rounded-xl px-3 py-2 text-sm"
          />

          <div className="pf-scroll flex gap-2 overflow-x-auto pb-1">
            {DOMAIN_FILTERS.map((domain) => (
              <button
                key={domain}
                type="button"
                onClick={() => setActiveDomain(domain)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  activeDomain === domain
                    ? "border-teal-600/70 bg-teal-400/10 text-teal-100"
                    : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600"
                }`}
              >
                {domain}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredIdeas.map((idea) => (
          <ProjectIdeaCard key={idea.id} idea={idea} onPersonalize={setSelectedIdea} />
        ))}
      </section>

      {filteredIdeas.length === 0 && (
        <p className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-400">
          No ideas match this filter right now.
        </p>
      )}

      <IdeaPersonalizeModal idea={selectedIdea} onClose={() => setSelectedIdea(null)} />
    </div>
  );
}

export default ExploreIdeasPage;