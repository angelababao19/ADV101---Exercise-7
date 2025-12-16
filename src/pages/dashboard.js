import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import {
  HomeIcon,
  ClipboardDocumentCheckIcon,
  UsersIcon,
  Cog6ToothIcon,
  PlusIcon,
  Bars3Icon,
  XMarkIcon,
  TrashIcon,
  CheckIcon,
  PencilIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [filterTab, setFilterTab] = useState("all"); // all, todo, completed
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [formData, setFormData] = useState({ title: "", description: "", due_date: "", status: "pending", project_id: null });
  const [projectFormData, setProjectFormData] = useState({ name: "", description: "" });

  // Modal states for delete & logout confirmations
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleteTargetType, setDeleteTargetType] = useState(null); // "task" or "project"
  const [showLogoutModal, setShowLogoutModal] = useState(false);

    // Profile form state
  const [profileForm, setProfileForm] = useState({ name: "" });
  const [profileAvatarFile, setProfileAvatarFile] = useState(null);
  const [profileAvatarPreview, setProfileAvatarPreview] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Auth gating â€” redirect if not logged in
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      router.push("/login");
      return;
    }
    const parsed = JSON.parse(storedUser);
    setUser(parsed);
    setProfileForm({ name: parsed.name || "" });
  }, [router]);

  useEffect(() => {
    document.body.classList.add("fullpage");
    return () => document.body.classList.remove("fullpage");
  }, []);

  // Fetch tasks and projects only if user is logged in
  useEffect(() => {
    if (user) {
      fetchTasks();
      fetchProjects();
    }
  }, [user]);

  async function fetchTasks(projectId = null) {
    setLoadingTasks(true);
    try {
      const url = projectId ? `/api/tasks?project_id=${projectId}` : "/api/tasks";
      const res = await fetch(url, {
        headers: { "X-User-ID": user.id },
      });
      const data = await res.json();
      const arr = Array.isArray(data) ? data : data.value || [];
      setTasks(arr);
    } catch (err) {
      console.error("Failed to load tasks", err);
    } finally {
      setLoadingTasks(false);
    }
  }

  async function fetchProjects() {
    setLoadingProjects(true);
    try {
      const res = await fetch("/api/projects", {
        headers: { "X-User-ID": user.id },
      });
      const data = await res.json();
      const arr = Array.isArray(data) ? data : data.value || [];
      setProjects(arr);
    } catch (err) {
      console.error("Failed to load projects", err);
    } finally {
      setLoadingProjects(false);
    }
  }

  async function createOrUpdateTask(e) {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert("Task title is required");
      return;
    }

    try {
      const method = editingTaskId ? "PUT" : "POST";
      const url = editingTaskId ? `/api/tasks/${editingTaskId}` : "/api/tasks";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-User-ID": user.id,
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description || null,
          due_date: formData.due_date || null,
          status: formData.status || "pending",
          project_id: formData.project_id || null,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        alert("Error: " + (err.error || res.statusText));
        return;
      }

      const result = await res.json();
      if (editingTaskId) {
        setTasks((t) => t.map((task) => (task.id === editingTaskId ? result : task)));
      } else {
        setTasks((t) => [result, ...t]);
      }

      setShowCreateModal(false);
      setFormData({ title: "", description: "", due_date: "", status: "pending", project_id: null });
      setEditingTaskId(null);
    } catch (err) {
      console.error(err);
      alert("An error occurred");
    }
  }

  async function createOrUpdateProject(e) {
    e.preventDefault();
    if (!projectFormData.name.trim()) {
      alert("Project name is required");
      return;
    }

    try {
      const method = editingProjectId ? "PUT" : "POST";
      const url = editingProjectId ? `/api/projects/${editingProjectId}` : "/api/projects";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-User-ID": user.id,
        },
        body: JSON.stringify(projectFormData),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        alert("Error: " + (err.error || res.statusText));
        return;
      }

      const result = await res.json();
      if (editingProjectId) {
        setProjects((p) => p.map((proj) => (proj.id === editingProjectId ? result : proj)));
      } else {
        setProjects((p) => [result, ...p]);
      }

      setShowProjectModal(false);
      setProjectFormData({ name: "", description: "" });
      setEditingProjectId(null);
    } catch (err) {
      console.error(err);
      alert("An error occurred");
    }
  }

  async function deleteTask(id) {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
        headers: { "X-User-ID": user.id },
      });

      if (!res.ok) {
        alert("Failed to delete task");
        return false;
      }

      setTasks((t) => t.filter((task) => task.id !== id));
      return true;
    } catch (err) {
      console.error(err);
      alert("An error occurred");
      return false;
    }
  }

  async function deleteProject(id) {
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: "DELETE",
        headers: { "X-User-ID": user.id },
      });

      if (!res.ok) {
        alert("Failed to delete project");
        return false;
      }

      setProjects((p) => p.filter((proj) => proj.id !== id));
      return true;
    } catch (err) {
      console.error(err);
      alert("An error occurred");
      return false;
    }
  }

  async function toggleTaskComplete(task) {
    const newStatus = task.status === "completed" ? "pending" : "completed";
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-User-ID": user.id,
        },
        body: JSON.stringify({ ...task, status: newStatus }),
      });

      if (!res.ok) {
        alert("Failed to update task");
        return;
      }

      const updated = await res.json();
      setTasks((t) => t.map((tk) => (tk.id === task.id ? updated : tk)));
    } catch (err) {
      console.error(err);
      alert("An error occurred");
    }
  }

  // Filter tasks (task search uses searchQuery), projects use same searchQuery when on Team tab
  const filteredTasks = tasks
    .filter((t) => {
      if (filterTab === "todo") return t.status !== "completed";
      if (filterTab === "completed") return t.status === "completed";
      return true;
    })
    .filter((t) => t.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sidebarItems = [
    { name: "Overview", icon: HomeIcon, key: "overview" },
    { name: "My Tasks", icon: ClipboardDocumentCheckIcon, key: "tasks" },
    { name: "Team", icon: UsersIcon, key: "team" },
    { name: "Profile", icon: Cog6ToothIcon, key: "profile" },
  ];

  const totalTasks = tasks.length;
  const pendingTasks = tasks.filter((t) => t.status !== "completed").length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;

    async function handleSaveProfile(e) {
    e?.preventDefault();
    if (!user) return alert("Login required");
    setSavingProfile(true);
    try {
      const payload = { name: profileForm.name.trim() };

      // If avatar file exists, convert to base64
      if (profileAvatarFile) {
        const base64 = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.onerror = reject;
          r.readAsDataURL(profileAvatarFile);
        });
        payload.avatar_base64 = base64;
      }

      // If changing password
      if (currentPassword && newPassword) {
        if (newPassword !== confirmPassword) {
          alert("Passwords don't match");
          setSavingProfile(false);
          return;
        }
        payload.current_password = currentPassword;
        payload.new_password = newPassword;
      }

      const res = await fetch(`/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-User-ID": user.id },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Save failed" }));
        throw new Error(err.error || "Save failed");
      }

      const updated = await res.json();
      // Update localStorage
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      stored.name = updated.name;
      if (updated.avatar_path) stored.avatar_path = updated.avatar_path;
      localStorage.setItem("user", JSON.stringify(stored));
      setUser(stored);
      
      // Reset form
      setProfileAvatarFile(null);
      setProfileAvatarPreview(null);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      alert("Profile updated successfully");
    } catch (err) {
      console.error(err);
      alert("Update failed: " + (err.message || err));
    } finally {
      setSavingProfile(false);
    }
  }

  function handleCancelProfile() {
    setProfileForm({ name: user?.name || "" });
    setProfileAvatarFile(null);
    setProfileAvatarPreview(null);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  function handleAvatarChange(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      alert("Avatar must be smaller than 2MB");
      return;
    }
    setProfileAvatarFile(f);
    const reader = new FileReader();
    reader.onload = () => setProfileAvatarPreview(reader.result);
    reader.readAsDataURL(f);
  }

  if (!user) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  return (
    <div className="flex h-screen w-full bg-[var(--white-blue)] text-[var(--text-dark)]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-10 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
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
          <button
            onClick={() => {
              setShowCreateModal(true);
              setEditingTaskId(null);
              setFormData({ title: "", description: "", due_date: "", status: "pending", project_id: null });
            }}
            className="w-full flex items-center justify-center gap-2 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 rounded-lg transition"
          >
            <PlusIcon className="w-5 h-5" />
            New Task
          </button>

          <button
            onClick={() => setShowLogoutModal(true)}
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
            <button className="md:hidden p-2 rounded-lg hover:bg-gray-100" onClick={() => setSidebarOpen(true)}>
              <Bars3Icon className="w-6 h-6 text-[var(--text-dark)]" />
            </button>
            <h1 className="text-3xl font-semibold">
              {activeTab === "overview"
                ? "Dashboard Overview"
                : activeTab === "tasks"
                ? "My Tasks"
                : activeTab === "team"
                ? "Team Collaboration"
                : "Profile"}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <input
              type="text"
              placeholder={activeTab === "team" ? "Search projects..." : "Search tasks..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-[var(--light-blue)] outline-none"
            />
            <img
              src={user?.avatar_path || `https://i.pravatar.cc/40?u=${user?.id}`}
              alt="User Avatar"
              className="w-10 h-10 rounded-full"
            />
          </div>
        </div>

        {/* Overview Section */}
        {activeTab === "overview" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <DashboardCard title="Total Tasks" value={String(totalTasks)} progress={100} color="bg-[var(--light-purple)]" />
              <DashboardCard title="To Do" value={String(pendingTasks)} progress={totalTasks ? Math.round((pendingTasks / totalTasks) * 100) : 0} color="bg-[var(--light-blue)]" />
              <DashboardCard title="Completed" value={String(completedTasks)} progress={totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0} color="bg-[var(--light-pink)]" />
            </div>

            <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100">
              <h2 className="text-xl font-semibold mb-4">Recent Tasks</h2>
              <ul className="space-y-3">
                {loadingTasks && <li className="text-[var(--muted)]">Loading...</li>}
                {!loadingTasks && filteredTasks.slice(0, 5).map((task) => (
                  <li key={task.id} className="flex justify-between items-center bg-[var(--white-blue)] p-3 rounded-lg">
                    <span>{task.title}</span>
                    <span className="text-sm text-[var(--muted)]">Due {task.due_date || "N/A"}</span>
                  </li>
                ))}
                {!loadingTasks && tasks.length === 0 && <li className="text-[var(--muted)]">No tasks yet.</li>}
              </ul>
            </div>
          </>
        )}

        {/* Tasks Tab */}
        {activeTab === "tasks" && (
          <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100">
            <h2 className="text-xl font-semibold mb-4">My Tasks</h2>

            {/* Filter Tabs */}
            <div className="flex gap-4 mb-6 border-b border-gray-200">
              {["all", "todo", "completed"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilterTab(tab)}
                  className={`pb-2 px-2 font-medium transition ${
                    filterTab === tab
                      ? "text-[var(--purple)] border-b-2 border-[var(--purple)]"
                      : "text-[var(--muted)] hover:text-[var(--text-dark)]"
                  }`}
                >
                  {tab === "all" ? "All Tasks" : tab === "todo" ? "To Do" : "Completed"}
                </button>
              ))}
            </div>

            {loadingTasks && <p className="text-[var(--muted)]">Loading...</p>}
            {!loadingTasks && filteredTasks.length === 0 && (
              <p className="text-[var(--muted)]">No tasks found. Create one using the "New Task" button.</p>
            )}
            {!loadingTasks && filteredTasks.length > 0 && (
              <div className="space-y-3">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`p-4 rounded-lg border flex justify-between items-center transition ${
                      task.status === "completed"
                        ? "bg-gray-50 border-gray-200 opacity-70"
                        : "bg-[var(--white-blue)] border-gray-200 hover:border-[var(--light-purple)]"
                    }`}
                  >
                    <div className="flex-1">
                      <div className={`font-medium ${task.status === "completed" ? "line-through text-[var(--muted)]" : ""}`}>
                        {task.title}
                      </div>
                      <div className="text-sm text-[var(--muted)]">{task.description || ""}</div>
                      <div className="text-xs text-[var(--muted)] mt-1">Due: {task.due_date || "N/A"}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleTaskComplete(task)}
                        className={`p-2 rounded-lg transition ${
                          task.status === "completed"
                            ? "bg-green-100 text-green-600"
                            : "bg-gray-100 text-[var(--muted)] hover:bg-[var(--light-purple)] hover:text-[var(--purple)]"
                        }`}
                        title={task.status === "completed" ? "Mark as pending" : "Mark as completed"}
                      >
                        <CheckIcon className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingTaskId(task.id);
                          setFormData({
                            title: task.title,
                            description: task.description || "",
                            due_date: task.due_date || "",
                            status: task.status || "pending",
                            project_id: task.project_id || null,
                          });
                          setShowCreateModal(true);
                        }}
                        className="p-2 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200"
                        title="Edit task"
                      >
                        <PencilIcon className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => {
                          setDeleteTargetId(task.id);
                          setDeleteTargetType("task");
                          setShowDeleteModal(true);
                        }}
                        className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200"
                        title="Delete task"
                      >
                        <TrashIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Team Tab */}
        {activeTab === "team" && (
          <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">My Projects</h2>
              <button
                onClick={() => {
                  setShowProjectModal(true);
                  setEditingProjectId(null);
                  setProjectFormData({ name: "", description: "" });
                }}
                className="flex items-center gap-2 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 px-4 rounded-lg transition"
              >
                <PlusIcon className="w-5 h-5" />
                New Project
              </button>
            </div>

            {loadingProjects && <p className="text-[var(--muted)]">Loading projects...</p>}
            {!loadingProjects && projects.length === 0 && (
              <p className="text-[var(--muted)]">No projects yet. Create one to get started.</p>
            )}
            {!loadingProjects && projects.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProjects.map((proj) => (
                  <div key={proj.id} className="p-4 bg-[var(--white-blue)] border border-gray-200 rounded-lg hover:border-[var(--light-purple)] transition">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{proj.name}</h3>
                        <p className="text-sm text-[var(--muted)]">{proj.description || "No description"}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => router.push(`/projects/${proj.id}`)}
                          className="p-2 rounded-lg bg-gray-100 text-[var(--muted)] hover:bg-gray-200"
                          title="View project"
                          aria-label={`View ${proj.name}`}
                        >
                          <EyeIcon className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingProjectId(proj.id);
                            setProjectFormData({
                              name: proj.name,
                              description: proj.description || "",
                            });
                            setShowProjectModal(true);
                          }}
                          className="p-2 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200"
                          title="Edit project"
                        >
                          <PencilIcon className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => {
                            setDeleteTargetId(proj.id);
                            setDeleteTargetType("project");
                            setShowDeleteModal(true);
                          }}
                          className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200"
                          title="Delete project"
                        >
                          <TrashIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-xs text-[var(--muted)]">Created {new Date(proj.created_at).toLocaleDateString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === "profile" && (
          <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100">
            <h2 className="text-xl font-semibold mb-6">Account & Profile</h2>

            <form onSubmit={handleSaveProfile} className="space-y-6">
              {/* Avatar & Name Section */}
              <div className="bg-[var(--white-blue)] p-6 rounded-lg space-y-4">
                <h3 className="font-medium">Profile Information</h3>
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center flex-shrink-0 border-2 border-gray-300">
                    <img 
                      src={profileAvatarPreview || user?.avatar_path || "https://i.pravatar.cc/80"} 
                      alt="avatar" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">Full Name</label>
                      <input
                        type="text"
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        placeholder="Enter your name"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Email</label>
                      <input
                        type="email"
                        value={user?.email || ""}
                        readOnly
                        className="w-full px-3 py-2 border border-gray-100 rounded-lg bg-gray-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Profile Picture</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="w-full text-sm"
                      />
                      <p className="text-xs text-[var(--muted)] mt-1">JPG, PNG (max 2MB)</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Password Change Section */}
              <div className="bg-[var(--white-blue)] p-6 rounded-lg space-y-4">
                <h3 className="font-medium">Security</h3>
                <p className="text-sm text-[var(--muted)]">Leave blank to keep your current password</p>
                <div className="space-y-3">
                  <input
                    type="password"
                    placeholder="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none"
                  />
                  <input
                    type="password"
                    placeholder="New password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none"
                  />
                  <input
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 px-4 rounded-lg disabled:opacity-50 transition"
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  onClick={handleCancelProfile}
                  className="bg-gray-200 hover:bg-gray-300 text-[var(--text-dark)] font-medium py-2 px-4 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Create/Edit Task Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-4">{editingTaskId ? "Edit Task" : "Create New Task"}</h2>

            <form onSubmit={createOrUpdateTask}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Task Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter task title"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--purple)] outline-none"
                  required
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Add details (optional)"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--purple)] outline-none"
                  rows="3"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Due Date</label>
                <input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--purple)] outline-none"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Project (optional)</label>
                <select
                  value={formData.project_id || ""}
                  onChange={(e) => setFormData({ ...formData, project_id: e.target.value || null })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--purple)] outline-none"
                >
                  <option value="">No project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--purple)] outline-none"
                >
                  <option value="pending">To Do</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 rounded-lg transition"
                >
                  {editingTaskId ? "Update Task" : "Create Task"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingTaskId(null);
                    setFormData({ title: "", description: "", due_date: "", status: "pending", project_id: null });
                  }}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-[var(--text-dark)] font-medium py-2 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create/Edit Project Modal */}
      {showProjectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-4">{editingProjectId ? "Edit Project" : "Create New Project"}</h2>

            <form onSubmit={createOrUpdateProject}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Project Name *</label>
                <input
                  type="text"
                  value={projectFormData.name}
                  onChange={(e) => setProjectFormData({ ...projectFormData, name: e.target.value })}
                  placeholder="Enter project name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--purple)] outline-none"
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={projectFormData.description}
                  onChange={(e) => setProjectFormData({ ...projectFormData, description: e.target.value })}
                  placeholder="Add project details (optional)"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--purple)] outline-none"
                  rows="3"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 rounded-lg transition"
                >
                  {editingProjectId ? "Update Project" : "Create Project"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowProjectModal(false);
                    setEditingProjectId(null);
                    setProjectFormData({ name: "", description: "" });
                  }}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-[var(--text-dark)] font-medium py-2 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-60 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-sm w-full p-6">
            <h3 className="text-lg font-medium mb-4">Delete {deleteTargetType}</h3>
            <p className="text-sm text-[var(--muted)] mb-6">
              Are you sure you want to delete this {deleteTargetType}? This action cannot be undone.
            </p>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  if (!deleteTargetId) return;
                  const ok =
                    deleteTargetType === "task"
                      ? await deleteTask(deleteTargetId)
                      : await deleteProject(deleteTargetId);
                  if (ok) {
                    setShowDeleteModal(false);
                    setDeleteTargetId(null);
                    setDeleteTargetType(null);
                  }
                }}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded-lg transition"
              >
                Delete
              </button>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteTargetId(null);
                  setDeleteTargetType(null);
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-[var(--text-dark)] font-medium py-2 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-60 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-sm w-full p-6">
            <h3 className="text-lg font-medium mb-4">Confirm logout</h3>
            <p className="text-sm text-[var(--muted)] mb-6">Are you sure you want to logout?</p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  localStorage.removeItem("user");
                  setShowLogoutModal(false);
                  router.push("/login");
                }}
                className="flex-1 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 rounded-lg transition"
              >
                Logout
              </button>
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-[var(--text-dark)] font-medium py-2 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DashboardCard({ title, value, color, progress }) {
  return (
    <div className={`p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100 ${color}`}>
      <p className="text-[var(--muted)] mb-2">{title}</p>
      <h3 className="text-3xl font-semibold mb-3">{value}</h3>
      <div className="w-full bg-white/50 h-2 rounded-full overflow-hidden">
        <div className="h-2 bg-[var(--purple)] transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>
      <p className="text-sm text-[var(--muted)] mt-1">{progress}% complete</p>
    </div>
  );
}
