import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Task, Project, PaginatedResponse } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Button, Input } from '../components/ui'

export const Route = createFileRoute('/developer')({
  component: DeveloperDashboard,
})

function DeveloperDashboard() {
  const { isAuthenticated, user: currentUser, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null)
  const [taskPage, setTaskPage] = useState(1)
  const [taskLimit] = useState(8)
  const [taskPagination, setTaskPagination] =
    useState<PaginatedResponse<Task>['data']['pagination'] | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [filterSearch, setFilterSearch] = useState('')
  const [filterDate, setFilterDate] = useState('')
  const [statusTotals, setStatusTotals] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  })
  const [isCreating, setIsCreating] = useState(false)
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    projectId: '',
  })

  useEffect(() => {
    if (
      !authLoading &&
      (!isAuthenticated || currentUser?.role !== 'DEVELOPER')
    ) {
      navigate({ to: '/login' })
    }
  }, [isAuthenticated, currentUser, authLoading, navigate])

  const fetchData = async () => {
    try {
      setLoading(true)
      const myId = Number(currentUser?.id ?? -1)
      const myEmail = currentUser?.email?.toLowerCase?.() ?? ''
      const isMine = (t: Task) => {
        const assignedToMatch =
          Number(t.assignedTo ?? -2) === myId ||
          String(t.assignedTo ?? '') === String(myId)
        const arrayMatch =
          Array.isArray(t.assignedUserIds) &&
          t.assignedUserIds.some(
            (id: any) => Number(id ?? -2) === myId || String(id ?? '') === String(myId),
          )
        const assigneeObjMatch =
          Array.isArray((t as any).assignees) &&
          (t as any).assignees.some(
            (u: any) =>
              Number(u?.id ?? -2) === myId ||
              String(u?.id ?? '') === String(myId) ||
              u?.email?.toLowerCase?.() === myEmail,
          )
        return assignedToMatch || arrayMatch || assigneeObjMatch
      }

      // 1) Server-filtered try
      const serverFiltered = await api.tasks.list({
        page: taskPage,
        limit: taskLimit,
        assignedTo: currentUser?.id,
        status: filterStatus || undefined,
      })
      let assignedTasks = (serverFiltered.data.tasks || []).filter(isMine)
      let pagination = serverFiltered.data.pagination

      // 2) Fallback: broad fetch then filter client-side if nothing returned
      if (!assignedTasks.length) {
        const broad = await api.tasks.list({
          page: taskPage,
          limit: 200,
        })
        assignedTasks = (broad.data.tasks || []).filter(isMine)
        pagination = broad.data.pagination
      }

      // client-side search and date filters
      const matchesSearch = (t: Task) =>
        filterSearch.trim() === '' ||
        t.title.toLowerCase().includes(filterSearch.toLowerCase()) ||
        (t.description || '').toLowerCase().includes(filterSearch.toLowerCase())

      const matchesDate = (t: Task) => {
        if (!filterDate) return true
        const d = new Date(t.createdAt || '')
        const iso = d.toISOString().slice(0, 10)
        return iso === filterDate
      }

      const filtered = assignedTasks.filter(
        (t) => matchesSearch(t) && matchesDate(t),
      )

      setTasks(filtered)
      setTaskPagination(pagination)

      // Build project list from assigned tasks; fetch details by id.
      const projectIds = Array.from(
        new Set(assignedTasks.map((t) => t.projectId)),
      )
      if (projectIds.length) {
        const projectDetails = await Promise.all(
          projectIds.map(async (id) => {
            try {
              const res = await api.projects.get(id as number)
              return res.data
            } catch {
              return null
            }
          }),
        )
        setProjects(projectDetails.filter((p): p is Project => p !== null))
      } else {
        setProjects([])
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sync developer workspace')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated && currentUser?.role === 'DEVELOPER') {
      fetchData()
    }
  }, [isAuthenticated, currentUser, taskPage, taskLimit, filterStatus, filterSearch, filterDate])

  // fetch status totals across all pages
  useEffect(() => {
    const loadTotals = async () => {
      try {
        const [allRes, pRes, ipRes, cRes] = await Promise.all([
          api.tasks.list({ page: 1, limit: 1, assignedTo: currentUser?.id }),
          api.tasks.list({
            page: 1,
            limit: 1,
            assignedTo: currentUser?.id,
            status: 'PENDING',
          }),
          api.tasks.list({
            page: 1,
            limit: 1,
            assignedTo: currentUser?.id,
            status: 'IN_PROGRESS',
          }),
          api.tasks.list({
            page: 1,
            limit: 1,
            assignedTo: currentUser?.id,
            status: 'COMPLETED',
          }),
        ])
        setStatusTotals({
          total: allRes.data.pagination.totalRecords,
          pending: pRes.data.pagination.totalRecords,
          inProgress: ipRes.data.pagination.totalRecords,
          completed: cRes.data.pagination.totalRecords,
        })
      } catch (e) {
        // ignore totals errors
      }
    }
    if (isAuthenticated && currentUser?.role === 'DEVELOPER') {
      loadTotals()
    }
  }, [isAuthenticated, currentUser])

  const handleStatusToggle = async (taskId: number, currentStatus: string) => {
    const nextStatusMap: Record<
      string,
      'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
    > = {
      PENDING: 'IN_PROGRESS',
      IN_PROGRESS: 'COMPLETED',
      COMPLETED: 'PENDING',
    }
    const nextStatus = nextStatusMap[currentStatus]

    setUpdatingTaskId(taskId)
    try {
      await api.tasks.updateStatus(taskId, nextStatus)
      await fetchData()
    } catch (err: any) {
      setError(err.message || 'Status update failed')
    } finally {
      setUpdatingTaskId(null)
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.projectId) {
      setError('Please select a project')
      return
    }
    setIsCreating(true)
    setError('')
    try {
      await api.tasks.create({
        ...newTask,
        status: 'PENDING',
        projectId: Number(newTask.projectId),
        assignedTo: currentUser!.id,
      })
      setNewTask({ title: '', description: '', projectId: '' })
      await fetchData()
    } catch (err: any) {
      setError(err.message || 'Failed to assign task')
    } finally {
      setIsCreating(false)
    }
  }

  if (authLoading || !isAuthenticated || currentUser?.role !== 'DEVELOPER') {
    return (
      <main className="page-wrap px-4 py-20 text-center">
        <div className="animate-pulse inline-block h-8 w-8 rounded-full bg-[var(--aqua)] opacity-20" />
      </main>
    )
  }

  return (
    <main className="page-wrap px-4 py-12">
      <header className="mb-12">
        <p className="island-kicker mb-2">Workspace</p>
        <h1 className="display-title text-4xl font-black text-[var(--ink)] leading-[1.1]">
          Developer <span className="text-[var(--mint)]">Dashboard</span>
        </h1>
        <p className="text-base text-[var(--ink-soft)] mt-3 max-w-xl">
          Track your assignments and update your progress for the team.
        </p>
      </header>

      <section className="grid gap-12 lg:grid-cols-3">
        {/* Assigned Tasks */}
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-bold text-[var(--ink)] mb-1">
                Assigned Tasks
              </h2>
              <p className="text-xs text-[var(--ink-soft)]">
                Showing {tasks.length} of {statusTotals.total}
              </p>
            </div>
            <div className="flex gap-2">
              <div className="filter-field">
                <span>Status</span>
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setTaskPage(1)
                    setFilterStatus(e.target.value)
                  }}
                >
                  <option value="">All</option>
                  <option value="PENDING">Pending</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
              <div className="filter-field">
                <span>Search</span>
                <input
                  type="search"
                  placeholder="Search tasks..."
                  value={filterSearch}
                  onChange={(e) => {
                    setTaskPage(1)
                    setFilterSearch(e.target.value)
                  }}
                />
              </div>
              <div className="filter-field">
                <span>Date</span>
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => {
                    setTaskPage(1)
                    setFilterDate(e.target.value)
                  }}
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 italic text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="island-shell h-28 rounded-[2rem] animate-pulse"
                />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="island-shell p-12 text-center rounded-[2.5rem]">
              <p className="text-[var(--ink-soft)] italic">
                No tasks currently assigned to you.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {tasks.map((task, index) => (
                <article
                  key={task.id}
                  className="island-shell p-6 rounded-[2rem] rise-in flex flex-col sm:flex-row sm:items-center justify-between gap-6"
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-[9px] font-black uppercase island-kicker text-[var(--ink-soft)]">
                        TASK #{task.id}
                      </span>
                      <span className="text-[10px] text-[var(--ink-soft)] font-semibold">
                        • Project:{' '}
                        {projects.find((p) => p.id === task.projectId)?.name ||
                          `Project #${task.projectId}`}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[var(--ink)] mb-1">
                      {task.title}
                    </h3>
                    <p className="text-xs text-[var(--ink-soft)] line-clamp-1">
                      {task.description || 'No additional details.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right sm:block hidden">
                      <p className="text-[9px] font-black uppercase island-kicker mb-1">
                        Status
                      </p>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                          task.status === 'COMPLETED'
                            ? 'bg-green-500/10 text-green-600'
                            : task.status === 'IN_PROGRESS'
                              ? 'bg-blue-500/10 text-blue-600'
                              : 'bg-orange-500/10 text-orange-600'
                        }`}
                      >
                        {task.status.replace('_', ' ')}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={updatingTaskId === task.id}
                      onClick={() => handleStatusToggle(task.id, task.status)}
                    >
                      Update
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-1 space-y-8">
          {/* Quick Assign Form */}
          <div className="island-shell p-8 rounded-[2.5rem]">
            <h2 className="text-lg font-black text-[var(--ink)] mb-4 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--mint)]" />
              Quick Assign
            </h2>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <Input
                label="Task Title"
                placeholder="Fix navigation bug..."
                required
                value={newTask.title}
                onChange={(e) =>
                  setNewTask({ ...newTask, title: e.target.value })
                }
              />
              <div className="space-y-1.5">
                <label className="island-kicker block ml-1 text-xs">
                  Project
                </label>
                <select
                  className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--ink)] focus:border-[var(--aqua)] focus:outline-none focus:ring-4 focus:ring-[var(--aqua)]/10 transition-all"
                  required
                  value={newTask.projectId}
                  onChange={(e) =>
                    setNewTask({ ...newTask, projectId: e.target.value })
                  }
                >
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                type="submit"
                className="w-full mt-2"
                isLoading={isCreating}
                disabled={!newTask.projectId}
              >
                Self-Assign
              </Button>
            </form>
          </div>

          {/* Project Context */}
          <div className="island-shell p-8 rounded-[2.5rem] sticky top-24">
            <h2 className="text-lg font-bold text-[var(--ink)] mb-6">
              Active Projects
            </h2>
            {projects.length === 0 ? (
              <p className="text-xs text-[var(--ink-soft)] italic">
                Syncing project data...
              </p>
            ) : (
              <ul className="space-y-4">
                {projects.map((project) => (
                  <li
                    key={project.id}
                    className="flex items-center gap-3 group"
                  >
                    <div className="h-2 w-2 rounded-full bg-[var(--aqua)] group-hover:scale-125 transition-transform" />
                    <div>
                      <p className="text-sm font-bold text-[var(--ink)] group-hover:text-[var(--brand)] transition-colors">
                        {project.name}
                      </p>
                      <p className="text-[10px] text-[var(--ink-soft)] font-semibold">
                        ID: #{project.id}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 pt-6 border-t border-[var(--line)]">
              <p className="text-[10px] text-[var(--ink-soft)] mb-2 italic">
                Role: {currentUser.role}
              </p>
              <p className="text-[10px] text-[var(--ink-soft)] italic">
                {currentUser.createdAt
                  ? new Date(currentUser.createdAt).toLocaleDateString()
                  : 'Joined recently'}
              </p>
            </div>
          </div>
        </aside>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold text-[var(--ink)] mb-4">My Projects</h2>
        {projects.length === 0 ? (
          <p className="text-[var(--ink-soft)] text-sm">No projects assigned yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <article
                key={project.id}
                className="p-4 rounded-2xl border border-[var(--line)] bg-white shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[var(--ink-soft)]">
                    Project
                  </span>
                  <span className="badge info">
                    <span className="badge-dot" /> #{project.id}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[var(--ink)] m-0">
                  {project.name}
                </h3>
                <p className="text-sm text-[var(--ink-soft)] mt-1 line-clamp-2">
                  {project.description || 'No description provided.'}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
