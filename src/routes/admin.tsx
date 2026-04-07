import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Task, Project, User, PaginatedResponse } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui'

export const Route = createFileRoute('/admin')({
  component: AdminDashboard,
})

function AdminDashboard() {
  const { isAuthenticated, user: currentUser, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    users: 0,
    projects: 0,
    tasks: 0,
  })
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [taskPage, setTaskPage] = useState(1)
  const [taskLimit] = useState(10)
  const [taskPagination, setTaskPagination] =
    useState<PaginatedResponse<Task>['data']['pagination'] | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [filterProject, setFilterProject] = useState<string>('')
  const [filterSearch, setFilterSearch] = useState('')
  const [filterDate, setFilterDate] = useState('')
  const [statusTotals, setStatusTotals] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || currentUser?.role !== 'ADMIN')) {
      navigate({ to: '/login' })
    }
  }, [isAuthenticated, currentUser, authLoading, navigate])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [usersRes, projectsRes, tasksRes] = await Promise.all([
          api.users.list(1, 5),
          api.projects.list(1, 5),
          api.tasks.list({
            page: taskPage,
            limit: taskLimit,
            status: filterStatus || undefined,
            projectId: filterProject ? Number(filterProject) : undefined,
          }),
        ])

        setStats({
          users: usersRes.data.pagination.totalRecords,
          projects: projectsRes.data.pagination.totalRecords,
          tasks: tasksRes.data.pagination.totalRecords,
        })
        setUsers(usersRes.data.users || [])
        setProjects(projectsRes.data.projects || [])
        // local search + date filters
        const matchesSearch = (t: Task) =>
          filterSearch.trim() === '' ||
          t.title.toLowerCase().includes(filterSearch.toLowerCase()) ||
          (t.description || '').toLowerCase().includes(filterSearch.toLowerCase())
        const matchesDate = (t: Task) => {
          if (!filterDate) return true
          const d = new Date(t.createdAt || '')
          return d.toISOString().slice(0, 10) === filterDate
        }
        const filtered = (tasksRes.data.tasks || []).filter(
          (t) => matchesSearch(t) && matchesDate(t),
        )
        setTasks(filtered)
        setTaskPagination(tasksRes.data.pagination)
      } catch (err: any) {
        setError(err.message || 'Failed to fetch dashboard statistics')
      } finally {
        setLoading(false)
      }
    }

    if (isAuthenticated && currentUser?.role === 'ADMIN') {
      fetchStats()
    }
  }, [
    isAuthenticated,
    currentUser,
    taskPage,
    taskLimit,
    filterStatus,
    filterProject,
    filterSearch,
    filterDate,
  ])

  // totals across all pages by status
  useEffect(() => {
    const loadTotals = async () => {
      try {
        const [allRes, pRes, ipRes, cRes] = await Promise.all([
          api.tasks.list({ page: 1, limit: 1 }),
          api.tasks.list({ page: 1, limit: 1, status: 'PENDING' }),
          api.tasks.list({ page: 1, limit: 1, status: 'IN_PROGRESS' }),
          api.tasks.list({ page: 1, limit: 1, status: 'COMPLETED' }),
        ])
        setStatusTotals({
          total: allRes.data.pagination.totalRecords,
          pending: pRes.data.pagination.totalRecords,
          inProgress: ipRes.data.pagination.totalRecords,
          completed: cRes.data.pagination.totalRecords,
        })
      } catch {
        // ignore totals error
      }
    }
    if (isAuthenticated && currentUser?.role === 'ADMIN') {
      loadTotals()
    }
  }, [isAuthenticated, currentUser])

  if (authLoading || !isAuthenticated || currentUser?.role !== 'ADMIN') {
    return (
      <main className="page-wrap px-4 py-20 text-center">
        <div className="animate-pulse inline-block h-8 w-8 rounded-full bg-[var(--aqua)] opacity-20" />
      </main>
    )
  }

  const statusCounts = tasks.reduce(
    (acc, t) => {
      acc[t.status] = (acc[t.status] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const statCards = [
    { title: 'Total Tasks', count: statusTotals.total || stats.tasks, color: '#fbb6ce' },
    { title: 'Pending', count: statusTotals.pending || statusCounts.PENDING || 0, color: '#facc9f' },
    {
      title: 'In Progress',
      count: statusTotals.inProgress || statusCounts.IN_PROGRESS || 0,
      color: '#dcd5ff',
    },
    { title: 'Completed', count: statusTotals.completed || statusCounts.COMPLETED || 0, color: '#c8f2d9' },
    { title: 'Projects', count: stats.projects, color: '#e5b1ff' },
    { title: 'Users', count: stats.users, color: '#f2d4ff' },
  ]

  return (
    <main className="page-wrap px-4 py-12">
      <header className="mb-12">
        <p className="island-kicker mb-2">Systems Overview</p>
        <h1 className="display-title text-4xl font-black text-[var(--ink)] leading-[1.1]">
          Admin <span className="text-[var(--brand)]">Dashboard</span>
        </h1>
        <p className="text-base text-[var(--ink-soft)] mt-3 max-w-xl">
          Welcome back, {currentUser.name}. Here is a summary of your management
          areas.
        </p>
      </header>

      {error && (
        <div className="mb-8 p-6 rounded-3xl bg-red-500/10 border border-red-500/20 text-red-500 italic text-sm">
          {error}
        </div>
      )}

      <section className="island-shell p-6 md:p-8 rounded-[20px] mt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h3 className="text-lg font-bold text-[var(--ink)] m-0">Stats</h3>
          <div className="flex items-center gap-2">
            <Button size="sm" className="bg-[#1f2937] text-white hover:bg-[#111827]">
              + Add Task
            </Button>
            <span className="badge warning">
              <span className="badge-dot" />
              15
            </span>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-4">
          {statCards.map((card, index) => (
            <div
              key={index}
              className="p-4 rounded-2xl shadow-sm border border-[var(--line)]"
              style={{ background: card.color }}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--ink)]">{card.title}</span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M4 11h16M4 17h16M4 7h16" />
                </svg>
              </div>
              <div className="text-3xl font-extrabold text-[var(--ink)] mt-2">
                {loading ? '...' : card.count}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 island-shell p-6 md:p-8 rounded-[20px]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h3 className="text-lg font-bold text-[var(--ink)] m-0">Tasks List</h3>
          <div className="filter-bar">
            <label className="filter-field">
              <span>Search</span>
              <input
                type="search"
                placeholder="Search by task"
                value={filterSearch}
                onChange={(e) => {
                  setTaskPage(1)
                  setFilterSearch(e.target.value)
                }}
              />
            </label>
            <label className="filter-field">
              <span>Date</span>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => {
                  setTaskPage(1)
                  setFilterDate(e.target.value)
                }}
              />
            </label>
            <label className="filter-field">
              <span>Status</span>
              <select
                value={filterStatus}
                onChange={(e) => {
                  setTaskPage(1)
                  setFilterStatus(e.target.value)
                }}
              >
                <option value="">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </label>
            <label className="filter-field">
              <span>Project</span>
              <select
                value={filterProject}
                onChange={(e) => {
                  setTaskPage(1)
                  setFilterProject(e.target.value)
                }}
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="table-shell">
          <table>
            <thead>
              <tr>
                <th>S No</th>
                <th>Project</th>
                <th>Task Name</th>
                <th>Assigned User</th>
                <th>Status</th>
                <th>Priority</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task, idx) => {
                const project = projects.find((p) => p.id === task.projectId)
                const assignee = users.find((u) => u.id === task.assignedTo)
                const priority = task.priority || 'Medium'
                const status = task.status || 'PENDING'
                return (
                  <tr key={task.id}>
                    <td>{String(idx + 1).padStart(2, '0')}</td>
                    <td>{project?.name || `#${task.projectId}`}</td>
                    <td>{task.title}</td>
                    <td>{assignee?.name || 'Unassigned'}</td>
                    <td>
                      <span
                        className={`badge ${
                          status === 'COMPLETED'
                            ? 'success'
                            : status === 'IN_PROGRESS'
                              ? 'info'
                              : 'warning'
                        }`}
                      >
                        <span className="badge-dot" />
                        {status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          priority === 'HIGH'
                            ? 'warning'
                            : priority === 'LOW'
                              ? 'success'
                              : 'info'
                        }`}
                      >
                        <span className="badge-dot" />
                        {priority}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {taskPagination && (
          <div className="flex items-center justify-end gap-3 mt-4 text-sm text-[var(--ink-soft)]">
            <Button
              variant="outline"
              size="sm"
              disabled={!taskPagination.hasPrevPage}
              onClick={() => setTaskPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <span>
              Page {taskPagination.currentPage} / {taskPagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={!taskPagination.hasNextPage}
              onClick={() =>
                setTaskPage((p) =>
                  taskPagination && taskPagination.hasNextPage ? p + 1 : p,
                )
              }
            >
              Next
            </Button>
          </div>
        )}
      </section>
    </main>
  )
}
