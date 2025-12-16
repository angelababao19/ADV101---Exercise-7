import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Layout from "../../components/Layout";
import {
  CheckIcon,
  PencilIcon,
  TrashIcon,
  ChatBubbleLeftIcon,
  PlusIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export default function ProjectPage() {
  const router = useRouter();
  const { id } = router.query;
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [queuedAttachments, setQueuedAttachments] = useState([]);
  const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

  // attachments state: { [taskId]: [ { id, file_url, uploaded_by, uploaded_by_name, created_at } ] }
  const [attachmentsByTask, setAttachmentsByTask] = useState({});

  // UI state
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", due_date: "", status: "pending", assigned_to: "" });
  const [creating, setCreating] = useState(false);

  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState("all");

  // Inline project edit
  const [editingProject, setEditingProject] = useState(false);
  const [projectForm, setProjectForm] = useState({ name: "", description: "" });
  const [savingProject, setSavingProject] = useState(false);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'task'|'project'|'comment', id, title }

  // Comments
  const [commentsTaskId, setCommentsTaskId] = useState(null);
  const [commentsTaskTitle, setCommentsTaskTitle] = useState("");
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [showCommentsModal, setShowCommentsModal] = useState(false);

  // Comment editing
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) setUser(JSON.parse(stored));
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      fetch(`/api/projects/${id}`, { headers: user ? { "X-User-ID": user.id } : undefined }).then((r) => r.ok ? r.json() : Promise.reject(r)),
      fetch(`/api/tasks?project_id=${id}`, { headers: user ? { "X-User-ID": user.id } : {} }).then((r) => r.ok ? r.json() : []),
      fetch(`/api/team_members?project_id=${id}`, { headers: user ? { "X-User-ID": user.id } : {} }).then((r) => r.ok ? r.json() : []),
    ])
      .then(([proj, t, m]) => {
        setProject(proj);
        setProjectForm({ name: proj?.name || "", description: proj?.description || "" });
        setTasks(Array.isArray(t) ? t : []);
        setMembers(Array.isArray(m) ? m : []);
      })
      .catch((err) => {
        console.warn(err);
      })
      .finally(() => setLoading(false));
  }, [id, user]);

  // Helper to check if file url looks like an image
  function isImageUrl(url) {
    if (!url) return false;
    const lower = url.toLowerCase();
    return lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".gif") || lower.endsWith(".webp") || lower.endsWith(".bmp") || lower.endsWith(".svg");
  }

  async function loadAttachments(taskId) {
    if (!taskId || !user) return;

    try {
      const res = await fetch(`/api/attachments?task_id=${taskId}`, {
        headers: { "X-User-ID": user.id },
      });
      if (!res.ok) {
        console.warn("Failed to load attachments for", taskId);
        return;
      }
      const arr = await res.json();
      setAttachmentsByTask((prev) => ({ ...prev, [taskId]: arr }));
    } catch (err) {
      console.error("Error loading attachments:", err);
    }
  }

  function openNewTask() {
    setEditingTask(null);
    setForm({ title: "", description: "", due_date: "", status: "pending", assigned_to: "" });
    setShowTaskModal(true);
  }

  function openEditTask(task) {
    setEditingTask(task);
    setForm({
      title: task.title || "",
      description: task.description || "",
      due_date: task.due_date ? task.due_date.split("T")[0] : "",
      status: task.status || "pending",
      assigned_to: task.assigned_to || "",
    });
    setShowTaskModal(true);
    // load attachments for this task
    loadAttachments(task.id);
  }

  async function submitTask(e) {
    e?.preventDefault();
    if (!form.title.trim()) return alert("Title required");
    if (!user) return alert("Login required");
    setCreating(true);
    try {
      const method = editingTask ? "PUT" : "POST";
      const url = editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks";
      const body = {
        title: form.title,
        description: form.description || null,
        due_date: form.due_date || null,
        status: form.status || "pending",
        project_id: id,
        assigned_to: form.assigned_to || null,
      };
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", "X-User-ID": user.id },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(err.error || "Failed");
      }
      const result = await res.json();
      if (editingTask) {
        setTasks((t) => t.map((tk) => (tk.id === result.id ? result : tk)));
        // reload attachments for this task (in case they've changed)
        loadAttachments(result.id);
      } else {
        setTasks((t) => [result, ...t]);

        // Upload any queued attachments for this newly created task
        if (queuedAttachments.length > 0) {
          for (const f of queuedAttachments) {
            const uploadedUrl = await uploadAttachment(f, result.id); // returns url or false
            if (!uploadedUrl) {
              console.warn("Failed to upload queued attachment:", f.name);
            } else {
              // Add to attachmentsByTask for new task
              setAttachmentsByTask((prev) => {
                const current = prev[result.id] || [];
                const newEntry = { id: null, file_url: uploadedUrl, uploaded_by: user.id, uploaded_by_name: user.name, created_at: new Date().toISOString() };
                return { ...prev, [result.id]: [newEntry, ...current] };
              });
            }
          }
          // clear queue after attempting uploads
          setQueuedAttachments([]);
        }
      }
      setShowTaskModal(false);
    } catch (err) {
      alert("Save failed: " + (err.message || err));
    } finally {
      setCreating(false);
    }
  }

  // Delete flow now uses modal
  function confirmDelete(target) {
    // target = { type: 'task'|'project'|'comment', id, title? }
    setDeleteTarget(target);
    setShowDeleteModal(true);
  }

  async function runDelete() {
    if (!deleteTarget || !user) {
      setShowDeleteModal(false);
      return;
    }

    const { type, id: targetId } = deleteTarget;

    try {
      if (type === "task") {
        const res = await fetch(`/api/tasks/${targetId}`, {
          method: "DELETE",
          headers: { "X-User-ID": user.id },
        });
        if (!res.ok) throw new Error("Delete failed");
        setTasks((t) => t.filter((x) => x.id !== targetId));
        // remove attachments state for the deleted task
        setAttachmentsByTask((prev) => {
          const copy = { ...prev };
          delete copy[targetId];
          return copy;
        });
      } else if (type === "project") {
        const res = await fetch(`/api/projects/${targetId}`, {
          method: "DELETE",
          headers: { "X-User-ID": user.id },
        });
        if (!res.ok) throw new Error("Delete failed");
        router.push("/dashboard");
      } else if (type === "comment") {
        const res = await fetch(`/api/comments?id=${targetId}`, {
          method: "DELETE",
          headers: { "X-User-ID": user.id },
        });
        if (!res.ok) throw new Error("Delete failed");
        // refresh comments list
        const list = await fetch(`/api/comments?task_id=${commentsTaskId}`);
        if (list.ok) setComments(await list.json());
      } else if (type === "member") {
        // prevent removing owner as a double-check
        if (String(targetId) === String(project.created_by)) {
          alert("Cannot remove project owner");
        } else {
          const res = await fetch(`/api/team_members?project_id=${project.id}&user_id=${targetId}`, {
            method: "DELETE",
            headers: { "X-User-ID": user.id },
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({ error: "Remove failed" }));
            throw new Error(err.error || "Remove failed");
          }
          // refresh members
          const mres = await fetch(`/api/team_members?project_id=${project.id}`);
          if (mres.ok) setMembers(await mres.json());
        }
      }
    } catch (err) {
      alert("Delete failed: " + (err.message || err));
    } finally {
      setShowDeleteModal(false);
      setDeleteTarget(null);
    }
  }

  async function deleteTaskOld(idToDelete) {
    // kept for backward-compat, but we now use confirmDelete
    confirmDelete({ type: "task", id: idToDelete });
  }

  async function toggleComplete(task) {
    if (!user) return alert("Login required");
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-User-ID": user.id },
      body: JSON.stringify({ ...task, status: task.status === "completed" ? "pending" : "completed" }),
    });
    if (!res.ok) return alert("Update failed");
    const updated = await res.json();
    setTasks((t) => t.map((tk) => (tk.id === updated.id ? updated : tk)));
  }

  // Invite UI
  const [inviteEmail, setInviteEmail] = useState("");
  async function inviteMember() {
    if (!user) return alert("Login required");
    if (!inviteEmail.trim()) return alert("Email required");
    try {
      const res = await fetch("/api/team_members", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-User-ID": user.id },
        body: JSON.stringify({ project_id: id, email: inviteEmail }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Invite failed" }));
        throw new Error(err.error || "Invite failed");
      }
      setInviteEmail("");
      const mres = await fetch(`/api/team_members?project_id=${id}`);
      if (mres.ok) setMembers(await mres.json());
    } catch (err) {
      alert("Invite failed: " + (err.message || err));
    }
  }

  // Comments modal
  async function openComments(taskId, taskTitle) {
    setCommentsTaskId(taskId);
    setCommentsTaskTitle(taskTitle);
    setShowCommentsModal(true);
    const res = await fetch(`/api/comments?task_id=${taskId}`);
    if (res.ok) {
      setComments(await res.json());
    } else {
      setComments([]);
    }
    // also load attachments when opening comments if desired
    loadAttachments(taskId);
  }

  async function postComment() {
    if (!user) return alert("Login required");
    if (!commentsTaskId) return alert("Select a task");
    if (!newComment.trim()) return;
    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-User-ID": user.id },
      body: JSON.stringify({ task_id: commentsTaskId, content: newComment }),
    });
    if (!res.ok) return alert("Comment failed");
    setNewComment("");
    const list = await fetch(`/api/comments?task_id=${commentsTaskId}`);
    if (list.ok) setComments(await list.json());
  }

  async function startEditComment(c) {
    setEditingCommentId(c.id);
    setEditingCommentText(c.content);
  }

  async function saveEditComment() {
    if (!editingCommentId || !editingCommentText.trim()) return alert("Content required");
    if (!user) return alert("Login required");
    const res = await fetch("/api/comments", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-User-ID": user.id },
      body: JSON.stringify({ id: editingCommentId, content: editingCommentText }),
    });
    if (!res.ok) return alert("Save failed");
    setEditingCommentId(null);
    setEditingCommentText("");
    const list = await fetch(`/api/comments?task_id=${commentsTaskId}`);
    if (list.ok) setComments(await list.json());
  }

  // Attachments: client reads file as base64 and POSTs to /api/attachments
  // Returns the uploaded file url string on success, or false on failure
  async function uploadAttachment(file, taskId) {
    if (!user) {
      alert("Login required");
      return false;
    }
    if (!taskId) {
      alert("Invalid task id");
      return false;
    }

    // Client-side maximum: 5 MB
    const MAX_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      alert("File too large — please use images smaller than 5 MB.");
      return false;
    }

    const reader = new FileReader();

    return await new Promise((resolve) => {
      reader.onload = async () => {
        const dataUrl = reader.result;
        const base64 = dataUrl.split(",")[1];

        try {
          const res = await fetch("/api/attachments", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-User-ID": user.id },
            body: JSON.stringify({ task_id: taskId, filename: file.name, data: base64 }),
          });

          if (!res.ok) {
            let bodyText = "";
            try {
              const json = await res.json();
              bodyText = json.detail || json.error || JSON.stringify(json);
            } catch (e) {
              bodyText = await res.text().catch(() => res.statusText);
            }
            console.error("Attachment upload failed:", res.status, bodyText);
            alert("Upload failed: " + (bodyText || res.statusText));
            resolve(false);
            return;
          }

          const body = await res.json();
          // return the URL so caller can add to UI
          resolve(body.url);
        } catch (err) {
          console.error("Attachment upload error:", err);
          alert("Upload failed: " + (err.message || err));
          resolve(false);
        }
      };

      reader.readAsDataURL(file);
    });
  }

  // Project inline save
  async function saveProject() {
    if (!user) return alert("Login required");
    if (!projectForm.name || !projectForm.name.trim()) return alert("Project name required");
    setSavingProject(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-User-ID": user.id },
        body: JSON.stringify({ name: projectForm.name.trim(), description: projectForm.description || null }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Save failed" }));
        throw new Error(err.error || "Save failed");
      }
      const updated = await res.json();
      setProject((p) => ({ ...p, ...updated }));
      setEditingProject(false);
    } catch (err) {
      alert("Save failed: " + (err.message || err));
    } finally {
      setSavingProject(false);
    }
  }

  const filtered = tasks
    .filter((t) => {
      if (filterTab === "todo") return t.status !== "completed";
      if (filterTab === "completed") return t.status === "completed";
      return true;
    })
    .filter((t) => t.title.toLowerCase().includes(search.toLowerCase()));

  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "completed").length;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  if (loading) return <Layout showSidebar={false} title="Project">Loading...</Layout>;
  if (!project) return <Layout showSidebar={false} title="Project">Project not found</Layout>;

  return (
    <Layout showSidebar={false} title="Project Details">
      <div className="space-y-6">
        {/* Header: title + inline edit */}
        <div className="flex items-center justify-between">
          <div>
            {editingProject ? (
              <div className="flex flex-col gap-2">
                <input
                  value={projectForm.name}
                  onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-[var(--light-purple)] outline-none text-xl font-semibold"
                />
                <textarea
                  value={projectForm.description}
                  onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-[var(--light-purple)] outline-none text-sm"
                  rows={2}
                />
                <div className="flex gap-2 mt-2">
                  <button onClick={saveProject} disabled={savingProject} className="flex items-center gap-2 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 px-4 rounded-lg transition">
                    <CheckIcon className="w-4 h-4" />
                    Save
                  </button>
                  <button onClick={() => { setEditingProject(false); setProjectForm({ name: project.name, description: project.description || "" }); }} className="bg-gray-200 px-4 py-2 rounded-lg">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3">
                <div>
                  <h2 className="text-3xl font-semibold text-[var(--text-dark)]">{project.name}</h2>
                  <p className="text-sm text-[var(--muted)] mt-1">{project.description || "Project Description"}</p>
                </div>
                {project.isOwner && (
                  <button onClick={() => setEditingProject(true)} title="Edit project" className="p-2 rounded-lg bg-[var(--white-blue)] hover:bg-[var(--light-purple)] transition">
                    <PencilIcon className="w-5 h-5 text-[var(--muted)]" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-[var(--muted)]">Progress</div>
            <div className="w-64 bg-gray-100 rounded h-3 overflow-hidden">
              <div className="h-3 bg-[var(--purple)]" style={{ width: `${percent}%` }} />
            </div>
            <div>
              <button onClick={openNewTask} className="flex items-center gap-2 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 px-4 rounded-lg transition">
                <PlusIcon className="w-5 h-5" />
                New Task
              </button>
            </div>
          </div>
        </div>

        {/* Progress Card */}
        <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-[var(--text-dark)]">Project Progress</h3>
            <span className="text-sm font-medium text-[var(--purple)]">{percent}% complete</span>
          </div>
          <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
            <div className="h-3 bg-[var(--purple)] transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
          <div className="flex gap-6 mt-4 text-sm">
            <div>
              <div className="text-[var(--muted)]">Total Tasks</div>
              <div className="text-2xl font-semibold text-[var(--text-dark)]">{total}</div>
            </div>
            <div>
              <div className="text-[var(--muted)]">Completed</div>
              <div className="text-2xl font-semibold text-green-600">{completed}</div>
            </div>
            <div>
              <div className="text-[var(--muted)]">To Do</div>
              <div className="text-2xl font-semibold text-orange-500">{total - completed}</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {/* Search & Filters */}
            <div className="bg-white p-4 rounded-[var(--card-radius)] shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="flex-1 px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-[var(--light-blue)] outline-none text-sm"
                />
                <div className="flex gap-2">
                  {["all", "todo", "completed"].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setFilterTab(tab)}
                      className={`px-3 py-2 rounded-lg font-medium text-sm transition ${
                        filterTab === tab ? "bg-[var(--light-purple)] text-[var(--white)]" : "text-[var(--muted)] hover:bg-[var(--white-blue)]"
                      }`}
                    >
                      {tab === "all" ? "All" : tab === "todo" ? "To Do" : "Completed"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tasks */}
            <div className="space-y-3">
              {filtered.length === 0 ? (
                <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm text-center text-[var(--muted)]">
                  No tasks found. Create one to get started!
                </div>
              ) : (
                filtered.map((t) => (
                  <div
                    key={t.id}
                    className={`p-4 rounded-[var(--card-radius)] shadow-sm transition ${
                      t.status === "completed" ? "bg-gray-50" : "bg-white hover:shadow-md"
                    }`}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <div className={`font-medium text-[var(--text-dark)] ${t.status === "completed" ? "line-through text-[var(--muted)]" : ""}`}>
                          {t.title}
                        </div>
                        {t.description && (
                          <div className="text-sm text-[var(--muted)] mt-1">{t.description}</div>
                        )}
                        <div className="flex gap-4 mt-2 text-xs text-[var(--muted)]">
                          <span>Due: {t.due_date || "N/A"}</span>
                          <span>Assigned: {t.assigned_to || "—"}</span>
                          <span className={`font-medium ${t.status === "completed" ? "text-green-600" : "text-orange-500"}`}>
                            {t.status === "completed" ? "✓ Completed" : "In Progress"}
                          </span>
                        </div>

                        {/* Display attachments for this task, if any */}
                        {attachmentsByTask[t.id] && attachmentsByTask[t.id].length > 0 && (
                          <div className="mt-3 flex gap-2 items-center">
                            {attachmentsByTask[t.id].map((att) => (
                              <a key={att.file_url} href={att.file_url} target="_blank" rel="noreferrer" className="w-16 h-16 rounded overflow-hidden border border-gray-200">
                                {isImageUrl(att.file_url) ? (
                                  <img src={att.file_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-xs text-[var(--muted)]">FILE</div>
                                )}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button onClick={() => toggleComplete(t)} className={`p-2 rounded-lg transition ${t.status === "completed" ? "bg-green-100 text-green-600" : "bg-gray-100 text-[var(--muted)] hover:bg-[var(--light-purple)] hover:text-[var(--purple)]"}`} title={t.status === "completed" ? "Mark as pending" : "Mark as completed"}>
                          <CheckIcon className="w-5 h-5" />
                        </button>
                        <button onClick={() => openEditTask(t)} className="p-2 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 transition" title="Edit task">
                          <PencilIcon className="w-5 h-5" />
                        </button>
                        <button onClick={() => confirmDelete({ type: "task", id: t.id, title: t.title })} className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition" title="Delete task">
                          <TrashIcon className="w-5 h-5" />
                        </button>
                        <button onClick={() => openComments(t.id, t.title)} className="p-2 rounded-lg bg-gray-100 text-[var(--muted)] hover:bg-[var(--light-blue)] hover:text-[var(--blue)] transition" title="View comments">
                          <ChatBubbleLeftIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right: Team */}
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-[var(--card-radius)] shadow-sm">
              <h3 className="font-semibold text-[var(--text-dark)] mb-4">Team Members</h3>
              {members.length === 0 ? (
                <div className="text-sm text-[var(--muted)]">No members yet.</div>
              ) : (
                <div className="space-y-3">
                  {members.map((m) => (
                    <div key={m.user_id} className="p-3 bg-[var(--white-blue)] rounded-lg flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-sm text-[var(--text-dark)]">{m.name}</div>
                        <div className="text-xs text-[var(--muted)] mt-0.5">{m.email}</div>
                        {m.role && <div className="text-xs text-[var(--purple)] font-medium mt-1">{m.role}</div>}
                      </div>

                      {project.isOwner && (
                        <div className="flex items-start">
                          {/* Don't allow owner to remove themselves */}
                          {String(m.user_id) !== String(project.created_by) ? (
                            <button
                              onClick={() => confirmDelete({ type: "member", id: m.user_id, title: m.name })}
                              className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition"
                              title={`Remove ${m.name}`}
                            >
                              <TrashIcon className="w-5 h-5" />
                            </button>
                          ) : (
                            <div className="text-xs text-[var(--muted)]">Owner</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {project.isOwner && (
                <div className="mt-4 space-y-2 border-t border-gray-100 pt-4">
                  <input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="Invite by email" className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-[var(--light-blue)] outline-none text-sm" />
                  <button onClick={inviteMember} className="w-full bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 rounded-lg transition text-sm">Send Invite</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/50 flex items-start md:items-center justify-center z-50 py-8 p-4 overflow-y-auto">
          <div className="bg-white rounded-[var(--card-radius)] shadow-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-[var(--text-dark)]">{editingTask ? "Edit Task" : "Create New Task"}</h2>
              <button onClick={() => setShowTaskModal(false)} className="text-[var(--muted)] hover:text-[var(--text-dark)] transition"><XMarkIcon className="w-6 h-6" /></button>
            </div>

            <form onSubmit={submitTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--text-dark)] mb-2">Task Title *</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Enter task title" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none" required />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-dark)] mb-2">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Add task details (optional)" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none" rows="3" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-dark)] mb-2">Due Date</label>
                  <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text-dark)] mb-2">Assign To</label>
                  <select value={form.assigned_to || ""} onChange={(e) => setForm({ ...form, assigned_to: e.target.value || "" })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none">
                    <option value="">Nobody</option>
                    {members.map((m) => (<option key={m.user_id} value={m.user_id}>{m.name}</option>))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text-dark)] mb-2">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none">
                    <option value="pending">To Do</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-dark)] mb-2">Attachment</label>
                <input
                  type="file"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;

                    // Client-side size check
                    if (file.size > MAX_ATTACHMENT_BYTES) {
                      alert("File too large — please use images smaller than 5 MB.");
                      return;
                    }

                    // If editing an existing task, upload immediately
                    if (editingTask && editingTask.id) {
                      const uploadResult = await uploadAttachment(file, editingTask.id);
                      if (uploadResult) {
                        // Add to attachments state for this task (ensure array exists)
                        setAttachmentsByTask((prev) => {
                          const current = prev[editingTask.id] || [];
                          const newEntry = { id: null, file_url: uploadResult, uploaded_by: user.id, uploaded_by_name: user.name, created_at: new Date().toISOString() };
                          return { ...prev, [editingTask.id]: [newEntry, ...current] };
                        });
                      }
                      return;
                    }

                    // If creating a new task, queue the file until the task is saved
                    setQueuedAttachments((q) => [...q, file]);
                    alert("File queued. Save the task to upload attachments.");
                  }}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg"
                />
                <p className="text-xs text-[var(--muted)] mt-1">Files are uploaded and linked to this task.</p>

                {/* Show attachments in the edit modal if editingTask attachments are loaded */}
                {editingTask && attachmentsByTask[editingTask.id] && attachmentsByTask[editingTask.id].length > 0 && (
                  <div className="mt-3 flex gap-2">
                    {attachmentsByTask[editingTask.id].map((att) => (
                      <a key={att.file_url} href={att.file_url} target="_blank" rel="noreferrer" className="w-16 h-16 rounded overflow-hidden border border-gray-200">
                        {isImageUrl(att.file_url) ? (
                          <img src={att.file_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-[var(--muted)]">FILE</div>
                        )}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button type="submit" disabled={creating} className="flex-1 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 rounded-lg transition disabled:opacity-50">{creating ? "Saving..." : editingTask ? "Update Task" : "Create Task"}</button>
                <button type="button" onClick={() => { setShowTaskModal(false); setEditingTask(null); setForm({ title: "", description: "", due_date: "", status: "pending", assigned_to: "" }); }} className="flex-1 bg-gray-200 hover:bg-gray-300 text-[var(--text-dark)] font-medium py-2 rounded-lg transition">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Comments Modal */}
      {showCommentsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-start md:items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-[var(--card-radius)] shadow-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold text-[var(--text-dark)]">Comments</h2>
                <p className="text-sm text-[var(--muted)] mt-1">{commentsTaskTitle}</p>
              </div>
              <button onClick={() => { setShowCommentsModal(false); setCommentsTaskId(null); setComments([]); }} className="text-[var(--muted)] hover:text-[var(--text-dark)] transition"><XMarkIcon className="w-6 h-6" /></button>
            </div>

            <div className="space-y-3 max-h-[50vh] md:max-h-64 overflow-y-auto mb-4">
              {comments.length === 0 ? (
                <p className="text-sm text-[var(--muted)] text-center py-4">No comments yet. Be the first to comment!</p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="bg-[var(--white-blue)] p-3 rounded-lg">
                    <p className="text-sm text-[var(--muted)] mt-1 whitespace-pre-wrap break-words">{c.content}</p>
                    <div className="text-xs text-[var(--muted)] mt-2">{new Date(c.created_at).toLocaleString()}</div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 border-t border-gray-100 pt-4">
              <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Add a comment..." className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[var(--light-purple)] outline-none" rows="2" />
              <div className="flex gap-2">
                <button onClick={postComment} className="flex-1 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium py-2 rounded-lg transition">Post Comment</button>
                <button onClick={() => { setShowCommentsModal(false); setCommentsTaskId(null); setComments([]); }} className="flex-1 bg-gray-200 hover:bg-gray-300 text-[var(--text-dark)] font-medium py-2 rounded-lg transition">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reusable Delete Confirmation Modal */}
      {showDeleteModal && deleteTarget && (
        <div className="fixed inset-0 bg-black/30 flex items-start md:items-center justify-center z-60 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6 max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-medium mb-4">Delete {deleteTarget.type}</h3>
            <p className="text-sm text-[var(--muted)] mb-6">Are you sure you want to remove this {deleteTarget.type}? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={runDelete} className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-3 rounded-lg">Delete</button>
              <button onClick={() => { setShowDeleteModal(false); setDeleteTarget(null); }} className="flex-1 bg-gray-200 hover:bg-gray-300 text-[var(--text-dark)] font-medium py-3 rounded-lg">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}