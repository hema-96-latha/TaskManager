import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { ProjectWithTasks, User, Task } from '../lib/api'
import { useAuth } from '../hooks/useAuth'

export const Route = createFileRoute('/projects_/$projectId')({
  component: ProjectDetailPage,
})

function ProjectDetailPage() {
  const { projectId } = Route.useParams()
  const { isAuthenticated, user: currentUser, loading: authLoading } = useAuth()
  const [project, setProject] = useState<ProjectWithTasks | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const isAdmin = currentUser?.role === 'ADMIN'

  const fetchData = async () => {
    try {
      setLoading(true)
      const [projectRes, usersRes] = await Promise.all([
        api.projects.get(Number(projectId)),
        api.users.list(1, 100),
      ])
      setProject(projectRes.data)
      setUsers(usersRes.data.users || [])
    } catch (err: any) {
      setError(err.message || 'Failed to load project details')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      fetchData()
    }
  }, [isAuthenticated, projectId])

  if (authLoading || (loading && !project)) {
    return (
      <main className="page-wrap px-4 py-20 text-center text-[var(--ink)]">
        <div className="animate-pulse inline-block h-8 w-8 rounded-full bg-[var(--aqua)] opacity-20" />
      </main>
    )
  }

  if (!isAuthenticated || (!isAdmin && !project)) {
    return (
      <main className="page-wrap px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-red-500 font-display">Access Denied</h1>
        <p className="mt-2 text-[var(--ink-soft)]">
          You do not have permission to view this project.
        </p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="page-wrap px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-red-500 font-display">Error</h1>
        <p className="mt-2 text-[var(--ink-soft)]">{error}</p>
        <Link to="/projects" className="mt-4 inline-block text-[var(--aqua)] hover:underline">
          Back to Projects
        </Link>
      </main>
    )
  }

  return (
    <main className="page-wrap px-4 py-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="mb-10">
        <div className="flex items-center gap-2 mb-4">
          <Link to="/projects" className="text-[10px] font-black tracking-widest text-[var(--ink-soft)] hover:text-[var(--aqua)] transition-colors uppercase">
            PROJECTS
          </Link>
          <span className="text-[var(--line)]">/</span>
          <span className="text-[10px] font-black tracking-widest text-[var(--ink-soft)] opacity-40 uppercase">
            DETAILS
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="island-kicker mb-2 text-[var(--aqua)]">Project #{project?.id}</p>
            <h1 className="display-title text-5xl font-black text-[var(--ink)] leading-[1.1]">
              {project?.name}
            </h1>
          </div>
          <div className="flex items-center gap-4 bg-[var(--surface)] p-3 rounded-2xl border border-[var(--line)]">
            <div className="text-right">
              <p className="text-[9px] font-black uppercase text-[var(--ink-soft)] opacity-40 leading-none mb-1">Created By</p>
              <p className="text-sm font-bold text-[var(--ink)]">
                {users.find(u => u.id === project?.createdBy)?.name || 'Admin'}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[var(--aqua)]/10 flex items-center justify-center font-black text-[var(--aqua)] text-lg">
              {(users.find(u => u.id === project?.createdBy)?.name || 'A').charAt(0)}
            </div>
          </div>
        </div>

        <p className="text-lg text-[var(--ink-soft)] mt-6 max-w-2xl leading-relaxed">
          {project?.description || 'No detailed description available for this initiative.'}
        </p>
      </header>

      <section className="grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between px-1">
            <h3 className="island-kicker text-[11px] uppercase font-black text-[var(--ink-soft)] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--aqua)]" />
              Project Tasks ({project?.tasks?.length || 0})
            </h3>
          </div>

          <div className="grid gap-4">
            {project?.tasks && project.tasks.length > 0 ? (
              project.tasks.map((task: Task, index) => (
                <article
                  key={task.id}
                  className="island-shell p-6 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-6 group hover:border-[var(--aqua)] transition-all duration-300"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black tracking-wider uppercase ${task.status === 'COMPLETED' ? 'bg-green-500/10 text-green-600' :
                        task.status === 'IN_PROGRESS' ? 'bg-blue-500/10 text-blue-600' :
                          'bg-orange-500/10 text-orange-600'
                        }`}>
                        {task.status.replace('_', ' ')}
                      </span>
                      <span className="text-[9px] font-black text-[var(--ink-soft)] opacity-40 tracking-widest">#{task.id}</span>
                    </div>
                    <h4 className="text-lg font-bold text-[var(--ink)] group-hover:text-[var(--brand)] transition-colors">{task.title}</h4>
                    <p className="text-sm text-[var(--ink-soft)] mt-2 italic line-clamp-2">{task.description || 'No description provided.'}</p>
                  </div>

                  <div className="flex flex-row md:flex-col items-center md:items-end gap-6 md:gap-2">
                    <div className="text-right">
                      <p className="text-[9px] font-black uppercase text-[var(--ink-soft)] opacity-40 mb-1">Assignee</p>
                      <p className="text-xs font-bold text-[var(--ink)]">
                        {users.find(u => u.id === task.assignedTo)?.name || 'Unassigned'}
                      </p>
                    </div>
                    <div className="text-right min-w-[80px]">
                      <p className="text-[9px] font-black uppercase text-[var(--ink-soft)] opacity-40 mb-1">Priority</p>
                      <p className={`text-xs font-black ${task.priority === 'HIGH' ? 'text-red-500' :
                        task.priority === 'MEDIUM' ? 'text-orange-500' :
                          'text-green-500'
                        }`}>{task.priority || 'MEDIUM'}</p>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="island-shell p-16 text-center rounded-[3rem] border-dashed bg-white/5">
                <p className="text-[var(--ink-soft)] italic text-lg font-display">No tasks created for this project yet.</p>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-1">
          <div className="island-shell p-8 rounded-[2.5rem] sticky top-24 bg-white/40 backdrop-blur-xl">
            <h3 className="island-kicker text-[11px] uppercase font-black text-[var(--ink-soft)] mb-8">
              Quick Insights
            </h3>

            <div className="space-y-8">
              <div>
                <p className="text-[9px] font-black uppercase text-[var(--ink-soft)] opacity-40 mb-2 tracking-widest">Initial Launch</p>
                <p className="text-base font-bold text-[var(--ink)]">
                  {project?.createdAt ? new Date(project.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  }) : 'Unknown'}
                </p>
              </div>

              <div>
                <p className="text-[9px] font-black uppercase text-[var(--ink-soft)] opacity-40 mb-2 tracking-widest">Latest Sync</p>
                <p className="text-base font-bold text-[var(--ink)]">
                  {project?.updatedAt ? new Date(project.updatedAt).toLocaleDateString() : 'Just now'}
                </p>
              </div>

              <div className="pt-8 border-t border-[var(--line)]">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-black text-[var(--ink-soft)] uppercase tracking-tighter opacity-60">Success Rate</span>
                  <span className="text-sm font-black text-[var(--aqua)]">
                    {project?.tasks ? Math.round((project.tasks.filter(t => t.status === 'COMPLETED').length / project.tasks.length) * 100 || 0) : 0}%
                  </span>
                </div>
                <div className="h-3 w-full bg-[var(--surface)] rounded-full overflow-hidden p-0.5 border border-[var(--line)]">
                  <div
                    className="h-full bg-gradient-to-r from-[var(--aqua)] to-[var(--mint)] rounded-full transition-all duration-1000"
                    style={{ width: `${project?.tasks ? (project.tasks.filter(t => t.status === 'COMPLETED').length / project.tasks.length) * 100 || 0 : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </aside>
      </section>
    </main>
  )
}