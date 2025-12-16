import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import {
  HomeIcon,
  ClipboardDocumentCheckIcon,
  UsersIcon,
  Cog6ToothIcon,
  PlusIcon,
  Bars3Icon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export default function Layout({ children, title, showSidebar = true }) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      const s = localStorage.getItem('user');
      if (s) setUser(JSON.parse(s));
    } catch (e) {
      // ignore parse errors
    }
  }, []);

  const sidebarItems = [
    { name: "Overview", icon: HomeIcon, key: "overview" },
    { name: "My Tasks", icon: ClipboardDocumentCheckIcon, key: "tasks" },
    { name: "Team", icon: UsersIcon, key: "team" },
    { name: "Settings", icon: Cog6ToothIcon, key: "settings" },
  ];

  return (
    <div className="flex h-screen w-full bg-[var(--white-blue)] text-[var(--text-dark)]">
      {showSidebar && (
        <>
          {sidebarOpen && <div className="fixed inset-0 bg-black/30 z-10 md:hidden" onClick={() => setSidebarOpen(false)} />}
          <aside
            className={`fixed md:static z-20 top-0 left-0 h-screen w-64 bg-white shadow-sm border-r border-gray-200 flex flex-col transform transition-transform duration-300 ${
              sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
            }`}
          >
            <div className="p-6 flex justify-between items-center border-b border-gray-100">
              <h1 className="text-2xl font-bold">TaskTrail</h1>
              <button className="md:hidden p-2 text-gray-500" onClick={() => setSidebarOpen(false)}>
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <nav className="flex-1 px-4 py-4 space-y-2">
              {sidebarItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => {
                    // navigate to dashboard and pass a tab if needed
                    router.push(`/dashboard?tab=${item.key}`);
                    setSidebarOpen(false);
                  }}
                  className="flex items-center w-full gap-3 p-3 rounded-lg transition text-[var(--muted)] hover:bg-[var(--white-blue)]"
                >
                  <item.icon className="w-5 h-5" />
                  {item.name}
                </button>
              ))}
            </nav>

            <div className="p-4 mt-auto space-y-3">
              <button
                onClick={() => router.push("/dashboard")}
                className="w-full flex items-center justify-center gap-2 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 rounded-lg transition"
              >
                <PlusIcon className="w-5 h-5" />
                Dashboard
              </button>

              <button
                onClick={() => {
                  localStorage.removeItem("user");
                  router.push("/login");
                }}
                className="w-full flex items-center justify-center gap-2 text-[var(--muted)] hover:text-red-500 hover:bg-red-50 font-medium py-2 rounded-lg transition"
              >
                Logout
              </button>
            </div>
          </aside>
        </>
      )}

      <main className={`flex-1 p-6 md:p-8 overflow-y-auto ${showSidebar ? "h-screen" : ""}`}>
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-2 rounded-lg hover:bg-gray-100" onClick={() => showSidebar && setSidebarOpen(true)}>
              <Bars3Icon className="w-6 h-6 text-[var(--text-dark)]" />
            </button>
            <h1 className="text-3xl font-semibold">{title || "TaskTrail"}</h1>
          </div>

          <div className="flex items-center gap-4">
            <img
              src={user?.avatar_path || `https://i.pravatar.cc/40?u=${user?.id || 'anon'}`}
              alt="User Avatar"
              className="w-10 h-10 rounded-full"
            />
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}
