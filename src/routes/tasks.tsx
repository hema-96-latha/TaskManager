import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Task, Project, User } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Button, Input } from '../components/ui'

export const Route = createFileRoute('/tasks')({
  component: TasksPage,
})

function TasksPage() {
  const { isAuthenticated, user: currentUser } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    projectId: '',
    assignedTo: '',
    status: 'PENDING',
  })

  const fetchData = async () => {
    try {
      const [tasksRes, projectsRes, usersRes] = await Promise.all([
        api.tasks.list(),
        api.projects.list(),
        api.users.list(),
      ])
      setTasks(tasksRes.data.tasks)
      setProjects(projectsRes.data.projects)
      setUsers(usersRes.data.users)
    } catch (err: any) {
      setError(err.message || 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated && currentUser?.role === 'ADMIN') {
      fetchData()
    }
  }, [isAuthenticated, currentUser])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsCreating(true)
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

    try {
      await api.tasks.updateStatus(taskId, nextStatus)
      fetchData()
    } catch (err: any) {
      setError(err.message || 'Update failed')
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

  if (!isAuthenticated || currentUser?.role !== 'ADMIN') {
    return (
      <main className="page-wrap px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-red-500">Access Denied</h1>
        <p className="mt-2 text-[var(--ink-soft)]">
          You must be an administrator to view this page.
        </p>
      </main>
    )
  }

  return (
    <main className="page-wrap px-4 py-12">
      <header className="mb-10">
        <p className="island-kicker mb-2">Operations</p>
        <h1 className="display-title text-4xl font-bold text-[var(--ink)]">
          Tasks Dashboard
        </h1>
        <p className="text-sm text-[var(--ink-soft)] mt-2">
          Manage assignments and track progress across all projects.
        </p>
      </header>

      <section className="grid gap-8 lg:grid-cols-4">
        {/* Create Task Form */}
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

        {/* Tasks List */}
        <div className="lg:col-span-3">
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
          ) : (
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
                        className={`px-2 py-1 rounded-md text-[9px] font-black transition-colors ${
                          task.status === 'COMPLETED'
                            ? 'bg-green-500/20 text-green-600'
                            : task.status === 'IN_PROGRESS'
                              ? 'bg-blue-500/20 text-blue-600'
                              : 'bg-orange-500/20 text-orange-600'
                        }`}
                      >
                        {task.status.replace('_', ' ')}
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
                      <span className="text-[10px] text-[var(--ink-soft)] font-semibold">
                        Project:{' '}
                        {projects.find((p) => p.id === task.projectId)?.name ||
                          '...'}
                      </span>
                      <span className="text-[10px] text-[var(--ink-soft)] font-semibold">
                        Assigned:{' '}
                        {users.find((u) => u.id === task.assignedTo)?.name ||
                          'Unassigned'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[10px]"
                        isLoading={deletingId === task.id}
                        onClick={() => handleDelete(task.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}


