import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const tabs = [
  { label: "Home", to: "/" },
  { label: "Explore Ideas", to: "/explore-ideas" },
  { label: "Skill Roadmaps", to: "/skill-roadmaps" },
  { label: "Build My Roadmap", to: "/build-my-roadmap" },
  { label: "Dashboard", to: "/dashboard" },
];

function linkClassName({ isActive }) {
  return [
    "rounded-full px-3 py-2 text-sm font-medium transition",
    isActive
      ? "border border-teal-700/70 bg-teal-400/12 text-teal-100"
      : "border border-transparent text-slate-300 hover:border-slate-700 hover:text-slate-100",
  ].join(" ");
}

function UserMenu() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <NavLink
        to="/auth"
        className="rounded-full border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-teal-700/60 hover:text-teal-100"
      >
        Sign In
      </NavLink>
    );
  }

  const displayName = profile?.name || user.email?.split("@")[0] || "User";
  const roleLabel = profile?.role === "professor" ? "Professor" : null;

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
        <span className="max-w-[120px] truncate text-xs text-slate-200">{displayName}</span>
        {roleLabel && (
          <span className="rounded-full border border-teal-700/40 bg-teal-400/10 px-1.5 py-0.5 text-[10px] text-teal-300">
            {roleLabel}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={handleSignOut}
        className="rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-400 transition hover:border-slate-600 hover:text-slate-200"
      >
        Sign Out
      </button>
    </div>
  );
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

        <div className="flex items-center gap-3">
          <nav className="pf-scroll -mx-1 flex overflow-x-auto pb-1 sm:mx-0 sm:pb-0">
            <div className="flex min-w-max items-center gap-1">
              {tabs.map((tab) => (
                <NavLink key={tab.to} end={tab.to === "/"} to={tab.to} className={linkClassName}>
                  {tab.label}
                </NavLink>
              ))}
            </div>
          </nav>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

export default Navbar;
