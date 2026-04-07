import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { User } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui'

export const Route = createFileRoute('/users')({
  component: UsersPage,
})

function UsersPage() {
  const { isAuthenticated, user: currentUser } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const fetchUsers = async () => {
    try {
      const response = await api.users.list()
      setUsers(response.data.users)
    } catch (err: any) {
      setError(err.message || 'Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated && currentUser?.role === 'ADMIN') {
      fetchUsers()
    }
  }, [isAuthenticated, currentUser])

  const handleToggleStatus = async (id: number, isActive: boolean | undefined) => {
    setUpdatingId(id)
    setError('')
    try {
      await api.users.updateStatus(id, !isActive)
      await fetchUsers()
    } catch (err: any) {
      setError(err.message || 'Failed to update user status')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleRoleChange = async (id: number, role: User['role']) => {
    setUpdatingId(id)
    setError('')
    try {
      await api.users.update(id, { role })
      await fetchUsers()
    } catch (err: any) {
      setError(err.message || 'Failed to update role')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDelete = async (id: number) => {
    setDeletingId(id)
    setError('')
    try {
      await api.users.delete(id)
      await fetchUsers()
    } catch (err: any) {
      setError(err.message || 'Failed to delete user')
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
      <header className="mb-8">
        <p className="island-kicker mb-2">Administration</p>
        <h1 className="display-title text-4xl font-bold text-[var(--ink)]">Users</h1>
        <p className="text-sm text-[var(--ink-soft)] mt-2">
          Manage access and roles for all project participants.
        </p>
      </header>

      <div className="island-shell p-4 md:p-6 rounded-[18px] mb-6">
        <div className="filter-bar">
          <div style={{ marginLeft: 'auto' }}>
            <Button size="sm" variant="secondary">
              + Add User
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <div className="p-6 rounded-[18px] bg-red-500/10 border border-red-500/20 text-red-500 italic">
          {error}
        </div>
      ) : loading ? (
        <div className="table-shell">
          <div className="p-6 animate-pulse text-[var(--ink-soft)]">Loading users-------</div>
        </div>
      ) : (
        <div className="table-shell">
          <table>
            <thead>
              <tr>
                <th>S No</th>
                <th>Name</th>
                <th>Created on</th>
                <th>Email</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, index) => (
                <tr key={user.id}>
                  <td>{String(index + 1).padStart(2, '0')}</td>
                  <td>{user.name}</td>
                  <td>
                    {user.createdAt
                      ? new Date(user.createdAt).toLocaleDateString()
                      : '--------'}
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <span
                      className={`badge ${
                        user.isActive === false ? 'danger' : 'success'
                      }`}
                    >
                      <span className="badge-dot" />
                      {user.isActive === false ? 'Inactive' : 'Active'}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[12px]"
                        isLoading={updatingId === user.id}
                        onClick={() =>
                          handleToggleStatus(user.id, user.isActive)
                        }
                      >
                        Toggle
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[12px]"
                        onClick={() =>
                          handleRoleChange(
                            user.id,
                            user.role === 'ADMIN' ? 'DEVELOPER' : 'ADMIN',
                          )
                        }
                        isLoading={updatingId === user.id}
                      >
                        Role
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-[12px]"
                        isLoading={deletingId === user.id}
                        onClick={() => handleDelete(user.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
