import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Project, Task, ProjectWithTasks, User } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Button, Input } from '../components/ui'
import { ProjectDetailsModal } from '../components/ProjectDetailsModal'

export const Route = createFileRoute('/projects')({
  component: ProjectsPage,
})

function ProjectsPage() {
  const { isAuthenticated, user: currentUser, loading: authLoading } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editValues, setEditValues] = useState({ name: '', description: '' })
  const [page, setPage] = useState(1)
  const [limit] = useState(9)
  const [showDeleted, setShowDeleted] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [newProject, setNewProject] = useState({ name: '', description: '' })
  const [projectTaskCounts, setProjectTaskCounts] = useState<Record<number, number>>({})
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null)
  const [projectDetail, setProjectDetail] = useState<ProjectWithTasks | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [users, setUsers] = useState<User[]>([])

  const isAdmin = currentUser?.role === 'ADMIN'
  const isDeveloper = currentUser?.role === 'DEVELOPER'

  const fetchProjects = async () => {
    try {
      setLoading(true)

      const usersRes = await api.users.list(1, 100)
      setUsers(usersRes.data.users || [])

      if (isAdmin) {
        const response = showDeleted
          ? await api.projects.listDeleted(page, limit)
          : await api.projects.list(page, limit)
        setProjects(response.data.projects)
      } else if (isDeveloper) {
        const myTasks = await api.developer.getWorkableTasks(
          currentUser!.id,
          currentUser!.email
        )

        const taskCounts: Record<number, number> = {}
        myTasks.forEach((t: Task) => {
          taskCounts[t.projectId] = (taskCounts[t.projectId] || 0) + 1
        })
        setProjectTaskCounts(taskCounts)

        const projectIds = Array.from(new Set(myTasks.map((t: Task) => t.projectId)))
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
          setProjects(projectDetails.filter((p): p is ProjectWithTasks => p !== null))
        } else {
          setProjects([])
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch projects')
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
      fetchProjects()
    }
  }, [isAuthenticated, currentUser, page, showDeleted])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsCreating(true)
    try {
      await api.projects.create({
        ...newProject,
        createdBy: currentUser!.id,
      })
      setNewProject({ name: '', description: '' })
      fetchProjects()
    } catch (err: any) {
      setError(err.message || 'Failed to create project')
    } finally {
      setIsCreating(false)
    }
  }

  const handleDelete = async (id: number) => {
    setDeletingId(id)
    setError('')
    try {
      await api.projects.delete(id)
      await fetchProjects()
    } catch (err: any) {
      setError(err.message || 'Failed to delete project')
    } finally {
      setDeletingId(null)
    }
  }

  const handleStartEdit = (project: Project) => {
    setEditingId(project.id)
    setEditValues({
      name: project.name,
      description: project.description || '',
    })
  }

  const handleSaveEdit = async (id: number) => {
    setError('')
    try {
      await api.projects.update(id, {
        name: editValues.name,
        description: editValues.description,
      })
      setEditingId(null)
      await fetchProjects()
    } catch (err: any) {
      setError(err.message || 'Failed to update project')
    }
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditValues({ name: '', description: '' })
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
          Please log in to view projects.
        </p>
      </main>
    )
  }

  return (
    <main className="page-wrap px-4 py-12">
      <header className="mb-8">
        <p className="island-kicker mb-2">Projects</p>
        <h1 className="display-title text-4xl font-bold text-[var(--ink)]">
          {isAdmin ? 'All Projects' : 'My Projects'}
        </h1>
        <p className="text-sm text-[var(--ink-soft)] mt-2">
          {isAdmin
            ? 'Track every initiative and its contributors.'
            : 'Projects you are assigned to work on.'}
        </p>
      </header>

      {isAdmin && (
        <>
          <div className="island-shell p-4 md:p-6 rounded-[18px] mb-6">
            <div className="filter-bar">
              <label className="filter-field">
                <span>Status</span>
                <select
                  value={showDeleted ? 'archived' : 'active'}
                  onChange={(e) => {
                    setShowDeleted(e.target.value === 'archived')
                    setPage(1)
                  }}
                >
                  <option value="active">Active</option>
                  <option value="archived">Archived</option>
                </select>
              </label>
              <div style={{ marginLeft: 'auto' }}>
                <Button size="sm" onClick={() => setShowForm((s) => !s)}>
                  {showForm ? 'Close Form' : '+ Add Project'}
                </Button>
              </div>
            </div>
          </div>

          {showForm && (
            <div className="island-shell p-5 md:p-6 rounded-[18px] mb-6">
              <h2 className="text-lg font-bold text-[var(--ink)] mb-4">
                Create Project
              </h2>
              <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-2">
                <Input
                  label="Project Name"
                  placeholder="Project Title"
                  required
                  value={newProject.name}
                  onChange={(e) =>
                    setNewProject({ ...newProject, name: e.target.value })
                  }
                />
                <Input
                  label="Description"
                  placeholder="Short summary"
                  value={newProject.description}
                  onChange={(e) =>
                    setNewProject({ ...newProject, description: e.target.value })
                  }
                />
                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="submit" isLoading={isCreating}>
                    Add Project
                  </Button>
                </div>
              </form>
            </div>
          )}
        </>
      )}

      {error ? (
        <div className="p-6 rounded-[18px] bg-red-500/10 border border-red-500/20 text-red-500 italic">
          {error}
        </div>
      ) : loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="island-shell h-32 rounded-[18px] animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="island-shell p-12 text-center rounded-[2.5rem]">
          <p className="text-[var(--ink-soft)] italic">
            {isAdmin
              ? 'No projects found.'
              : 'No projects assigned to you yet.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <article
              key={project.id}
              onClick={() => handleOpenDetail(project.id)}
              className="p-5 rounded-2xl border border-[var(--line)] shadow-sm bg-white flex flex-col gap-3 group relative hover:border-[var(--aqua)] transition-all rise-in cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink-soft)] uppercase tracking-wider">
                  Project
                </span>
                <div className="flex gap-2 relative z-10" onClick={e => e.stopPropagation()}>
                  {isAdmin && (
                    <>
                      {editingId === project.id ? (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-[12px]"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSaveEdit(project.id);
                            }}
                          >
                            Save
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-[12px]"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCancelEdit();
                            }}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-[12px]"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartEdit(project);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-[12px]"
                            isLoading={deletingId === project.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(project.id);
                            }}
                          >
                            Delete
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {editingId === project.id ? (
                  <div className="space-y-3" onClick={e => e.stopPropagation()}>
                    <Input
                      label="Name"
                      value={editValues.name}
                      onChange={(e) =>
                        setEditValues({ ...editValues, name: e.target.value })
                      }
                    />
                    <Input
                      label="Description"
                      value={editValues.description}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                ) : (
                  <>
                    <h3 className="text-lg font-bold text-[var(--ink)] m-0 group-hover:text-[var(--aqua)] transition-colors">
                      {project.name}
                    </h3>
                    <p className="text-sm text-[var(--ink-soft)] m-0 line-clamp-2">
                      {project.description || 'No description provided.'}
                    </p>
                  </>
                )}
                <div className="flex items-center justify-between text-xs text-[var(--ink-soft)] mt-4">
                  <span className="badge info">
                    <span className="badge-dot" /> ID #{project.id}
                  </span>
                  <div className="flex items-center gap-3">
                    {isDeveloper && projectTaskCounts[project.id] != null && (
                      <span className="text-[10px] font-semibold text-[var(--ink-soft)]">
                        {projectTaskCounts[project.id]} task{projectTaskCounts[project.id] !== 1 ? 's' : ''}
                      </span>
                    )}
                    <span>
                      {project.createdAt
                        ? new Date(project.createdAt).toLocaleDateString()
                        : '--------'}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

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
