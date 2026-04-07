import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Project, PaginatedResponse } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Button, Input } from '../components/ui'

export const Route = createFileRoute('/projects')({
  component: ProjectsPage,
})

function ProjectsPage() {
  const { isAuthenticated, user: currentUser } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editValues, setEditValues] = useState({ name: '', description: '' })
  const [page, setPage] = useState(1)
  const [limit] = useState(9)
  const [pagination, setPagination] =
    useState<PaginatedResponse<Project>['data']['pagination'] | null>(null)
  const [showDeleted, setShowDeleted] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [newProject, setNewProject] = useState({ name: '', description: '' })

  const fetchProjects = async () => {
    try {
      const response = showDeleted
        ? await api.projects.listDeleted(page, limit)
        : await api.projects.list(page, limit)
      setProjects(response.data.projects)
      setPagination(response.data.pagination)
    } catch (err: any) {
      setError(err.message || 'Failed to fetch projects')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated && currentUser?.role === 'ADMIN') {
      fetchProjects()
    }
  }, [isAuthenticated, currentUser])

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
      <header className="mb-8">
        <p className="island-kicker mb-2">Projects</p>
        <h1 className="display-title text-4xl font-bold text-[var(--ink)]">
          All Projects
        </h1>
        <p className="text-sm text-[var(--ink-soft)] mt-2">
          Track every initiative and its contributors.
        </p>
      </header>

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
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <article
              key={project.id}
              className="p-5 rounded-2xl border border-[var(--line)] shadow-sm bg-white flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink-soft)]">
                  Project
                </span>
                <div className="flex gap-2">
                  {editingId === project.id ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[12px]"
                        onClick={() => handleSaveEdit(project.id)}
                      >
                        Save
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-[12px]"
                        onClick={handleCancelEdit}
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
                        onClick={() => handleStartEdit(project)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-[12px]"
                        isLoading={deletingId === project.id}
                        onClick={() => handleDelete(project.id)}
                      >
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              </div>
              {editingId === project.id ? (
                <>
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
                </>
              ) : (
                <>
                  <h3 className="text-lg font-bold text-[var(--ink)] m-0">
                    {project.name}
                  </h3>
                  <p className="text-sm text-[var(--ink-soft)] m-0 line-clamp-2">
                    {project.description || 'No description provided.'}
                  </p>
                </>
              )}
              <div className="flex items-center justify-between text-xs text-[var(--ink-soft)]">
                <span className="badge info">
                  <span className="badge-dot" /> ID #{project.id}
                </span>
                <span>
                  {project.createdAt
                    ? new Date(project.createdAt).toLocaleDateString()
                    : '--------'}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}


