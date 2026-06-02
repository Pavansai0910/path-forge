import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { getAnalyticsData, getPfAnalyticsData } from "../lib/analytics";
import { readStorage, STORAGE_KEYS } from "../lib/storage";
import { useAuth } from "../context/AuthContext";
import { fetchAllAnalyticsEvents, fetchAllProfiles, fetchAllProgress } from "../lib/db";

const TEAL = "#5eead4";
const SLATE = "#3b4250";

function StatCard({ label, value, sub }) {
  return (
    <div className="pf-panel rounded-2xl p-5">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-100">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-700 bg-[#16181d] px-3 py-2 text-xs text-slate-200 shadow-xl">
      <p className="font-semibold">{label}</p>
      <p className="text-teal-300">
        {payload[0].value} {payload[0].name}
      </p>
    </div>
  );
}

function timeAgo(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── Section: AI-generated roadmaps (pathforge.analytics) ────────────────────

function AiRoadmapsSection() {
  const { events } = useMemo(() => getAnalyticsData(), []);
  const allProgress = useMemo(() => readStorage(STORAGE_KEYS.PROGRESS, {}), []);

  const creationEvents = useMemo(() => events.filter((e) => e.type === "roadmap_created"), [events]);
  const milestoneEvents = useMemo(() => events.filter((e) => e.type === "milestone_completed"), [events]);

  const totalRoadmaps = creationEvents.length;

  const contextCounts = useMemo(() => {
    const counts = {};
    for (const e of creationEvents) {
      const key = e.context || e.title || "Unknown";
      counts[key] = (counts[key] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [creationEvents]);

  const avgCompletion = useMemo(() => {
    if (!creationEvents.length) return 0;
    let total = 0;
    let counted = 0;
    for (const e of creationEvents) {
      const prog = allProgress[e.roadmapId];
      if (prog && e.totalPhases > 0) {
        total += (prog.completed.length / e.totalPhases) * 100;
        counted += 1;
      }
    }
    return counted > 0 ? Math.round(total / counted) : 0;
  }, [creationEvents, allProgress]);

  const dropoffData = useMemo(() => {
    const maxPhase = {};
    for (const e of milestoneEvents) {
      const current = maxPhase[e.roadmapId] ?? -1;
      if (e.phaseIndex > current) maxPhase[e.roadmapId] = e.phaseIndex;
    }
    const counts = {};
    for (const phaseIndex of Object.values(maxPhase)) {
      const label = `Phase ${phaseIndex + 1}`;
      counts[label] = (counts[label] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        return parseInt(a.name.replace("Phase ", ""), 10) - parseInt(b.name.replace("Phase ", ""), 10);
      });
  }, [milestoneEvents]);

  const roadmapRows = useMemo(() => {
    return creationEvents
      .slice()
      .reverse()
      .map((e) => {
        const prog = allProgress[e.roadmapId];
        const completed = prog?.completed?.length || 0;
        const total = e.totalPhases || 0;
        const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
        const date = new Date(e.timestamp).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
        return { title: e.title, context: e.context, date, pct };
      });
  }, [creationEvents, allProgress]);

  if (totalRoadmaps === 0) return null;

  return (
    <div className="space-y-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">AI-Generated Roadmaps</p>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Roadmaps Generated"
          value={totalRoadmaps}
          sub={`${milestoneEvents.length} milestone completions`}
        />
        <StatCard
          label="Avg Completion Rate"
          value={`${avgCompletion}%`}
          sub="Across roadmaps with progress"
        />
        <StatCard
          label="Active Roadmaps"
          value={Object.values(allProgress).filter((p) => p.completed.length > 0).length}
          sub="With at least one phase done"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="pf-panel rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wide text-slate-500">Most Studied Topics / Goals</p>
          {contextCounts.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No data yet.</p>
          ) : (
            <div className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={contextCounts} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" tick={{ fill: "#9ba3af", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fill: "#9ba3af", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={90}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="count" name="roadmaps" radius={[0, 4, 4, 0]}>
                    {contextCounts.map((_, i) => (
                      <Cell key={i} fill={i === 0 ? TEAL : SLATE} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="pf-panel rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wide text-slate-500">Drop-off by Milestone</p>
          <p className="mt-1 text-xs text-slate-500">Last phase completed per roadmap</p>
          {dropoffData.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No milestone completions yet.</p>
          ) : (
            <div className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dropoffData} margin={{ left: 0, right: 16 }}>
                  <XAxis dataKey="name" tick={{ fill: "#9ba3af", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#9ba3af", fontSize: 11 }} axisLine={false} tickLine={false} width={24} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="count" name="students stopped" fill={TEAL} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <section className="pf-panel rounded-2xl p-5">
        <p className="text-xs uppercase tracking-wide text-slate-500">All Roadmaps Created</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500">Roadmap</th>
                <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500">Goal</th>
                <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500">Date</th>
                <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500">Progress</th>
              </tr>
            </thead>
            <tbody>
              {roadmapRows.map((row, i) => (
                <tr key={i} className="border-b border-slate-800/50">
                  <td className="py-3 pr-4 text-slate-200">{row.title}</td>
                  <td className="py-3 pr-4 text-slate-400">{row.context}</td>
                  <td className="py-3 pr-4 text-slate-400">{row.date}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full rounded-full bg-teal-400" style={{ width: `${row.pct}%` }} />
                      </div>
                      <span className="text-xs text-slate-400">{row.pct}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ─── Section: Skill Roadmap progress (pf_analytics) ──────────────────────────

function SkillProgressSection() {
  const { roadmapsStarted, milestonesCompleted } = useMemo(() => getPfAnalyticsData(), []);

  const totalStarted = roadmapsStarted.length;
  const totalMilestones = milestonesCompleted.length;

  // Most active skill by milestone count
  const skillMilestoneCounts = useMemo(() => {
    const counts = {};
    for (const e of milestonesCompleted) {
      const key = e.skillId;
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [milestonesCompleted]);

  const mostActiveSkillId = useMemo(() => {
    return Object.entries(skillMilestoneCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  }, [skillMilestoneCounts]);

  // Avg completion rate: completed phases / total phases per skill (from pf_progress_*)
  const avgCompletion = useMemo(() => {
    if (!roadmapsStarted.length) return 0;
    let total = 0;
    let counted = 0;
    const seenSkills = new Set(roadmapsStarted.map((r) => r.skillId));
    for (const skillId of seenSkills) {
      const completed = readStorage(`pf_progress_${skillId}`, []);
      // total phases for this skill — look up from SKILL_ROADMAPS isn't available here,
      // so estimate from pf_analytics: most phases any skill has completed = proxy
      if (completed.length > 0) {
        // use 3 as canonical phase count since all skillRoadmaps have 3 phases
        total += (completed.length / 3) * 100;
        counted += 1;
      }
    }
    return counted > 0 ? Math.round(total / counted) : 0;
  }, [roadmapsStarted]);

  // Bar chart data: milestones per skill
  const barData = useMemo(() => {
    return Object.entries(skillMilestoneCounts)
      .map(([skillId, count]) => ({ name: skillId.replace(/-/g, " "), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [skillMilestoneCounts]);

  // Timeline: last 10 events merged and sorted
  const timeline = useMemo(() => {
    const starts = roadmapsStarted.map((e) => ({
      type: "started",
      label: e.skillName,
      sub: "Started roadmap",
      timestamp: e.timestamp,
    }));
    const completions = milestonesCompleted.map((e) => ({
      type: "milestone",
      label: e.skillId.replace(/-/g, " "),
      sub: e.phaseTitle,
      timestamp: e.timestamp,
    }));
    return [...starts, ...completions]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10);
  }, [roadmapsStarted, milestonesCompleted]);

  if (totalStarted === 0 && totalMilestones === 0) return null;

  return (
    <div className="space-y-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">Skill Roadmap Progress</p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Roadmaps Started" value={totalStarted} />
        <StatCard label="Milestones Completed" value={totalMilestones} />
        <StatCard
          label="Most Active Skill"
          value={mostActiveSkillId ? mostActiveSkillId.replace(/-/g, " ") : "—"}
          sub={mostActiveSkillId ? `${skillMilestoneCounts[mostActiveSkillId]} phases done` : undefined}
        />
        <StatCard label="Avg Completion Rate" value={`${avgCompletion}%`} sub="Across started skills" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Bar chart */}
        <section className="pf-panel rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wide text-slate-500">Milestones Completed per Skill</p>
          {barData.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No milestones yet.</p>
          ) : (
            <div className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ left: 0, right: 16 }}>
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#9ba3af", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fill: "#9ba3af", fontSize: 11 }} axisLine={false} tickLine={false} width={24} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="count" name="milestones" radius={[4, 4, 0, 0]}>
                    {barData.map((_, i) => (
                      <Cell key={i} fill={i === 0 ? TEAL : SLATE} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Timeline */}
        <section className="pf-panel rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wide text-slate-500">Recent Activity</p>
          {timeline.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No activity yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {timeline.map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${
                      item.type === "milestone" ? "bg-teal-400" : "bg-slate-500"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm capitalize text-slate-200">{item.label}</p>
                    <p className="truncate text-xs text-slate-400">{item.sub}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500">{timeAgo(item.timestamp)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

// ─── Professor Cohort View (Supabase data) ───────────────────────────────────

function CohortSection() {
  const [events, setEvents] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [allProgress, setAllProgress] = useState([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    async function load() {
      const [evts, profs, prog] = await Promise.all([
        fetchAllAnalyticsEvents(),
        fetchAllProfiles(),
        fetchAllProgress(),
      ]);
      setEvents(evts);
      setProfiles(profs);
      setAllProgress(prog);
      setFetching(false);
    }
    load();
  }, []);

  const totalStudents = useMemo(
    () => profiles.filter((p) => p.role === "student").length,
    [profiles]
  );

  const milestoneEvents = useMemo(
    () => events.filter((e) => e.event_type === "milestone_completed" || e.event_type === "pf_milestone_completed"),
    [events]
  );

  const skillCounts = useMemo(() => {
    const counts = {};
    for (const e of milestoneEvents) {
      const key = e.skill_name || e.skill_id || "Unknown";
      counts[key] = (counts[key] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [milestoneEvents]);

  const avgCompletion = useMemo(() => {
    if (!allProgress.length) return 0;
    const rates = allProgress.map((p) => {
      const done = (p.completed_phases || []).length;
      return done > 0 ? Math.min((done / 3) * 100, 100) : 0;
    });
    return Math.round(rates.reduce((a, b) => a + b, 0) / rates.length);
  }, [allProgress]);

  const studentRows = useMemo(() => {
    return profiles
      .filter((p) => p.role === "student")
      .map((p) => {
        const prog = allProgress.filter((r) => r.user_id === p.id);
        const totalDone = prog.reduce((acc, r) => acc + (r.completed_phases || []).length, 0);
        const roadmapsActive = prog.filter((r) => (r.completed_phases || []).length > 0).length;
        return { name: p.name || p.email, college: p.college, totalDone, roadmapsActive };
      })
      .sort((a, b) => b.totalDone - a.totalDone);
  }, [profiles, allProgress]);

  if (fetching) {
    return (
      <div className="pf-panel rounded-2xl p-8 text-center">
        <p className="animate-pulse text-sm text-slate-400">Loading cohort data...</p>
      </div>
    );
  }

  if (!events.length && !profiles.length) {
    return (
      <div className="pf-panel rounded-2xl p-8 text-center">
        <p className="text-sm text-slate-400">No student data yet. Students need to sign up and use PathForge.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">Cohort Overview — All Students</p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Students" value={totalStudents} sub="Registered accounts" />
        <StatCard label="Total Milestones" value={milestoneEvents.length} sub="Across all students" />
        <StatCard
          label="Most Studied Skill"
          value={skillCounts[0]?.name || "—"}
          sub={skillCounts[0] ? `${skillCounts[0].count} completions` : undefined}
        />
        <StatCard label="Avg Completion" value={`${avgCompletion}%`} sub="Across all roadmaps" />
      </div>

      {skillCounts.length > 0 && (
        <section className="pf-panel rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wide text-slate-500">Popular Skills Across Cohort</p>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillCounts} layout="vertical" margin={{ left: 8, right: 16 }}>
                <XAxis type="number" tick={{ fill: "#9ba3af", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: "#9ba3af", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={100}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="count" name="completions" radius={[0, 4, 4, 0]}>
                  {skillCounts.map((_, i) => (
                    <Cell key={i} fill={i === 0 ? TEAL : SLATE} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {studentRows.length > 0 && (
        <section className="pf-panel rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wide text-slate-500">Student Activity</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500">Student</th>
                  <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500">College</th>
                  <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500">Active Roadmaps</th>
                  <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500">Milestones Done</th>
                </tr>
              </thead>
              <tbody>
                {studentRows.map((row, i) => (
                  <tr key={i} className="border-b border-slate-800/50">
                    <td className="py-3 pr-4 text-slate-200">{row.name}</td>
                    <td className="py-3 pr-4 text-slate-400">{row.college || "—"}</td>
                    <td className="py-3 pr-4 text-slate-300">{row.roadmapsActive}</td>
                    <td className="py-3">
                      <span className="rounded-full border border-teal-700/40 bg-teal-400/10 px-2.5 py-1 text-xs text-teal-300">
                        {row.totalDone}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function DashboardPage() {
  const { user, profile } = useAuth();
  const { events } = useMemo(() => getAnalyticsData(), []);
  const { roadmapsStarted, milestonesCompleted } = useMemo(() => getPfAnalyticsData(), []);

  const isProfessor = profile?.role === "professor";
  const hasAnyData =
    events.length > 0 || roadmapsStarted.length > 0 || milestonesCompleted.length > 0;

  return (
    <div className="space-y-6">
      <section className="pf-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">
              {isProfessor ? "Professor View" : "My Progress"}
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-slate-100">Analytics Dashboard</h1>
            <p className="mt-2 text-sm text-slate-400">
              {isProfessor
                ? "See your own activity and your full cohort's progress below."
                : "Track your learning activity. Sign in as a professor to see cohort-wide data."}
            </p>
          </div>
          {!user && (
            <a
              href="/auth"
              className="pf-button rounded-lg px-4 py-2 text-sm font-medium"
            >
              Sign in to sync
            </a>
          )}
        </div>
      </section>

      {isProfessor && (
        <CohortSection />
      )}

      {!hasAnyData ? (
        <div className="pf-panel rounded-2xl p-10 text-center">
          <p className="text-slate-400">
            Start a roadmap to see your progress here.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          <SkillProgressSection />
          <AiRoadmapsSection />
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
