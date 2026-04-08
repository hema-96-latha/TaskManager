import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Task, Project, User, ProjectWithTasks } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Button, Input } from '../components/ui'
import { ProjectDetailsModal } from '../components/ProjectDetailsModal'

export const Route = createFileRoute('/tasks')({
  component: TasksPage,
})

function TasksPage() {
  const { isAuthenticated, user: currentUser, loading: authLoading } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null)

  const [taskPage, setTaskPage] = useState(1)
  const [taskLimit] = useState(12)
  const [pagination, setPagination] = useState<any>(null)

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    projectId: '',
    assignedTo: '',
    status: 'PENDING' as const,
  })

  // Modal State
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null)
  const [projectDetail, setProjectDetail] = useState<ProjectWithTasks | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const isAdmin = currentUser?.role === 'ADMIN'
  const isDeveloper = currentUser?.role === 'DEVELOPER'

  const fetchData = async () => {
    try {
      setLoading(true)

      const usersRes = await api.users.list(1, 100)
      setUsers(usersRes.data.users || [])

      if (isAdmin) {
        const [tasksRes, projectsRes] = await Promise.all([
          api.tasks.list({ page: taskPage, limit: taskLimit }),
          api.projects.list(1, 100),
        ])
        setTasks(tasksRes.data.tasks || [])
        setPagination(tasksRes.data.pagination)
        setProjects(projectsRes.data.projects || [])
      } else if (isDeveloper) {
        const assignedTasks = await api.developer.getWorkableTasks(
          currentUser!.id,
          currentUser!.email
        )

        setTasks(assignedTasks)
        setPagination(null)

        const projectIds = Array.from(
          new Set(assignedTasks.map((t: Task) => t.projectId)),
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
          setProjects(
            projectDetails.filter((p): p is ProjectWithTasks => p !== null),
          )
        } else {
          setProjects([])
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenDetail = async (id: number) => {
    setSelectedProjectId(id)
    setDetailLoading(true)
    try {
      const res = await api.projects.get(id)
      setProjectDetail(res.data)
    } catch (e: any) {
      setError('Failed to load details: ' + e.message)
    } finally {
      setDetailLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated && (isAdmin || isDeveloper)) {
      fetchData()
    }
  }, [isAuthenticated, isAdmin, taskPage])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsCreating(true)
    setError('')
    try {
      await api.tasks.create({
        ...newTask,
        projectId: Number(newTask.projectId),
        assignedTo: Number(newTask.assignedTo),
      })
      setNewTask({ ...newTask, title: '', description: '' })
      fetchData()
    } catch (err: any) {
      setError(err.message || 'Failed to create task')
    } finally {
      setIsCreating(false)
    }
  }

  const handleStatusUpdate = async (taskId: number, currentStatus: string) => {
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
      fetchData()
    } catch (err: any) {
      setError(err.message || 'Update failed')
    } finally {
      setUpdatingTaskId(null)
    }
  }

  const handleDelete = async (taskId: number) => {
    setDeletingId(taskId)
    setError('')
    try {
      await api.tasks.delete(taskId)
      fetchData()
    } catch (err: any) {
      setError(err.message || 'Delete failed')
    } finally {
      setDeletingId(null)
    }
  }

  if (authLoading) {
    return (
      <main className="page-wrap px-4 py-20 text-center">
        <div className="animate-pulse inline-block h-8 w-8 rounded-full bg-[var(--aqua)] opacity-20" />
      </main>
    )
  }

  if (!isAuthenticated) {
    return (
      <main className="page-wrap px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-red-500">Access Denied</h1>
        <p className="mt-2 text-[var(--ink-soft)]">
          Please log in to view tasks.
        </p>
      </main>
    )
  }

  return (
    <main className="page-wrap px-4 py-12">
      <header className="mb-10">
        <p className="island-kicker mb-2">Operations</p>
        <h1 className="display-title text-4xl font-bold text-[var(--ink)]">
          {isAdmin ? 'Tasks Dashboard' : 'My Tasks'}
        </h1>
        <p className="text-sm text-[var(--ink-soft)] mt-2">
          {isAdmin
            ? 'Manage assignments and track progress across all projects.'
            : 'View and update your assigned tasks.'}
        </p>
      </header>

      <section className={`grid gap-8 ${isAdmin ? 'lg:grid-cols-4' : ''}`}>
        {isAdmin && (
          <aside className="lg:col-span-1">
            <div className="island-shell p-6 rounded-[2rem] sticky top-24">
              <h2 className="display-title text-lg font-bold text-[var(--ink)] mb-4">
                Assign Task
              </h2>
              <form onSubmit={handleCreate} className="space-y-3">
                <Input
                  label="Task Title"
                  placeholder="Database Migrations"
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
                    className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-sm text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--aqua)] transition-all"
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

                <div className="space-y-1.5">
                  <label className="island-kicker block ml-1 text-xs">
                    Assignee
                  </label>
                  <select
                    className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-sm text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--aqua)] transition-all"
                    required
                    value={newTask.assignedTo}
                    onChange={(e) =>
                      setNewTask({ ...newTask, assignedTo: e.target.value })
                    }
                  >
                    <option value="">Select Developer</option>
                    {users
                      .filter((u) => u.role === 'DEVELOPER')
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                  </select>
                </div>

                <Button
                  type="submit"
                  className="w-full mt-2"
                  isLoading={isCreating}
                >
                  Dispatch Task
                </Button>
              </form>
            </div>
          </aside>
        )}

        <div className={isAdmin ? 'lg:col-span-3' : ''}>
          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 italic">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="island-shell h-32 rounded-2xl animate-pulse"
                />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="island-shell p-12 text-center rounded-[2.5rem]">
              <p className="text-[var(--ink-soft)] italic">
                {isAdmin
                  ? 'No tasks found.'
                  : 'No tasks currently assigned to you.'}
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6 px-1">
                <h3 className="island-kicker text-[10px] uppercase font-black text-[var(--ink-soft)] opacity-60">
                  {isAdmin ? 'All Assignments' : 'Your Tasks'}
                </h3>
                {pagination && isAdmin && (
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 text-[10px] font-black"
                      disabled={taskPage === 1 || loading}
                      onClick={() => setTaskPage((p) => p - 1)}
                    >
                      PREV
                    </Button>
                    <span className="text-[10px] font-black text-[var(--ink-soft)]">
                      {taskPage} / {pagination.totalPages || 1}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 text-[10px] font-black"
                      disabled={!pagination.hasNextPage || loading}
                      onClick={() => setTaskPage((p) => p + 1)}
                    >
                      NEXT
                    </Button>
                  </div>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {tasks.map((task, index) => (
                  <article
                    key={task.id}
                    className="island-shell p-6 rounded-2xl rise-in flex flex-col justify-between group"
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[9px] font-black island-kicker text-[var(--ink-soft)]">
                          TASK #{task.id}
                        </span>
                        <button
                          onClick={() => handleStatusUpdate(task.id, task.status)}
                          disabled={updatingTaskId === task.id}
                          className={`px-2 py-1 rounded-md text-[9px] font-black transition-colors ${task.status === 'COMPLETED'
                            ? 'bg-green-500/20 text-green-600'
                            : task.status === 'IN_PROGRESS'
                              ? 'bg-blue-500/20 text-blue-600'
                              : 'bg-orange-500/20 text-orange-600'
                            }`}
                        >
                          {updatingTaskId === task.id
                            ? '...'
                            : task.status.replace('_', ' ')}
                        </button>
                      </div>
                      <h3 className="text-base font-bold text-[var(--ink)] leading-tight">
                        {task.title}
                      </h3>
                      <p className="text-xs text-[var(--ink-soft)] mt-2">
                        {task.description || 'No additional details provided.'}
                      </p>
                    </div>
                    <footer className="mt-4 pt-4 border-t border-[var(--line)] flex items-center justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <span
                          className="text-[10px] text-[var(--ink-soft)] font-semibold cursor-pointer hover:text-[var(--aqua)] transition-colors"
                          onClick={() => handleOpenDetail(task.projectId)}
                        >
                          Project:{' '}
                          {projects.find((p) => p.id === task.projectId)?.name ||
                            `Project #${task.projectId}`}
                        </span>
                        {isAdmin && (
                          <span className="text-[10px] text-[var(--ink-soft)] font-semibold">
                            Assigned:{' '}
                            {users.find((u) => u.id === task.assignedTo)?.name ||
                              'Unassigned'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-[10px]"
                            isLoading={deletingId === task.id}
                            onClick={() => handleDelete(task.id)}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    </footer>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <ProjectDetailsModal
        isOpen={!!selectedProjectId}
        onClose={() => setSelectedProjectId(null)}
        loading={detailLoading}
        projectDetail={projectDetail}
        users={users}
      />
    </main>
  )
}
