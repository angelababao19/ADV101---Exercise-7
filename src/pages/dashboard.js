import { useEffect, useState } from "react";
import {
  HomeIcon,
  ClipboardDocumentCheckIcon,
  UsersIcon,
  Cog6ToothIcon,
  PlusIcon,
  Bars3Icon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    document.body.classList.add("fullpage");
    return () => document.body.classList.remove("fullpage");
  }, []);

  const sidebarItems = [
    { name: "Overview", icon: HomeIcon, key: "overview" },
    { name: "My Tasks", icon: ClipboardDocumentCheckIcon, key: "tasks" },
    { name: "Team", icon: UsersIcon, key: "team" },
    { name: "Settings", icon: Cog6ToothIcon, key: "settings" },
  ];

  return (
    <div className="flex h-screen w-full bg-[var(--white-blue)] text-[var(--text-dark)]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-10 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

    {/* Sidebar */}
    <aside
        className={`fixed md:static z-20 top-0 left-0 h-screen w-64 bg-white shadow-sm border-r border-gray-200 flex flex-col transform transition-transform duration-300 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
    >

        <div className="p-6 flex justify-between items-center border-b border-gray-100">
          <h1 className="text-2xl font-bold">TaskTrail</h1>
          <button
            className="md:hidden p-2 text-gray-500"
            onClick={() => setSidebarOpen(false)}
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2">
          {sidebarItems.map((item) => (
            <button
              key={item.key}
              onClick={() => {
                setActiveTab(item.key);
                setSidebarOpen(false);
              }}
              className={`flex items-center w-full gap-3 p-3 rounded-lg transition ${
                activeTab === item.key
                  ? "bg-[var(--light-purple)] text-[var(--text-dark)]"
                  : "text-[var(--muted)] hover:bg-[var(--white-blue)]"
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </button>
          ))}
        </nav>

        <div className="p-4 mt-auto space-y-3">
            <button className="w-full flex items-center justify-center gap-2 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 rounded-lg transition">
                <PlusIcon className="w-5 h-5" />
                New Project
            </button>

            <button
                onClick={() => (window.location.href = "/")}
                className="w-full flex items-center justify-center gap-2 text-[var(--muted)] hover:text-red-500 hover:bg-red-50 font-medium py-2 rounded-lg transition"
            >
                Logout
            </button>
        </div>

      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto h-screen">
        {/* Topbar */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2 rounded-lg hover:bg-gray-100"
              onClick={() => setSidebarOpen(true)}
            >
              <Bars3Icon className="w-6 h-6 text-[var(--text-dark)]" />
            </button>
            <h1 className="text-3xl font-semibold">
              {activeTab === "overview"
                ? "Dashboard Overview"
                : activeTab === "tasks"
                ? "My Tasks"
                : activeTab === "team"
                ? "Team Collaboration"
                : "Settings"}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <input
              type="text"
              placeholder="Search tasks..."
              className="px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-[var(--light-blue)] outline-none"
            />
            <img
              src="https://i.pravatar.cc/40"
              alt="User Avatar"
              className="w-10 h-10 rounded-full"
            />
          </div>
        </div>

        {/* Overview Section */}
        {activeTab === "overview" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <DashboardCard
                title="Active Projects"
                value="5"
                progress={70}
                color="bg-[var(--light-purple)]"
              />
              <DashboardCard
                title="Pending Tasks"
                value="14"
                progress={40}
                color="bg-[var(--light-blue)]"
              />
              <DashboardCard
                title="Upcoming Deadlines"
                value="3"
                progress={90}
                color="bg-[var(--light-pink)]"
              />
            </div>

            <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100">
              <h2 className="text-xl font-semibold mb-4">Recent Tasks</h2>
              <ul className="space-y-3">
                {[
                  { title: "Finalize project brief", due: "Today" },
                  { title: "Design UI mockups", due: "Tomorrow" },
                  { title: "Team meeting", due: "Friday" },
                ].map((task, i) => (
                  <li
                    key={i}
                    className="flex justify-between items-center bg-[var(--white-blue)] p-3 rounded-lg"
                  >
                    <span>{task.title}</span>
                    <span className="text-sm text-[var(--muted)]">
                      Due {task.due}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* Tasks Tab */}
        {activeTab === "tasks" && (
          <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100">
            <p className="text-[var(--muted)]">Your tasks will appear here.</p>
          </div>
        )}

        {/* Team Tab */}
        {activeTab === "team" && (
          <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100">
            <p className="text-[var(--muted)]">
              Invite team members to collaborate on projects.
            </p>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100">
            <p className="text-[var(--muted)]">
              Customize your preferences here.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

// Dashboard card component with progress bar
function DashboardCard({ title, value, color, progress }) {
  return (
    <div
      className={`p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100 ${color}`}
    >
      <p className="text-[var(--muted)] mb-2">{title}</p>
      <h3 className="text-3xl font-semibold mb-3">{value}</h3>
      <div className="w-full bg-white/50 h-2 rounded-full overflow-hidden">
        <div
          className="h-2 bg-[var(--purple)] transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="text-sm text-[var(--muted)] mt-1">{progress}% complete</p>
    </div>
  );
}
