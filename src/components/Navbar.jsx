import { NavLink } from "react-router-dom";

const tabs = [
  { label: "Home", to: "/" },
  { label: "Explore Ideas", to: "/explore-ideas" },
  { label: "Skill Roadmaps", to: "/skill-roadmaps" },
  { label: "Build My Roadmap", to: "/build-my-roadmap" },
];

function linkClassName({ isActive }) {
  return [
    "rounded-full px-3 py-2 text-sm font-medium transition",
    isActive
      ? "border border-teal-700/70 bg-teal-400/12 text-teal-100"
      : "border border-transparent text-slate-300 hover:border-slate-700 hover:text-slate-100",
  ].join(" ");
}

function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#0a0a0a]/85 backdrop-blur">
      <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
        <NavLink to="/" className="w-fit">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-300" />
            <span className="font-['Sora'] text-lg font-semibold tracking-tight text-slate-100">PathForge</span>
          </div>
        </NavLink>

        <nav className="pf-scroll -mx-1 flex overflow-x-auto pb-1 sm:mx-0 sm:pb-0">
          <div className="flex min-w-max items-center gap-1">
            {tabs.map((tab) => (
              <NavLink key={tab.to} end={tab.to === "/"} to={tab.to} className={linkClassName}>
                {tab.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;