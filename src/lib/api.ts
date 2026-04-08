/**
 * API Service for Project Task Management
 * Base URL: https://project-task-management-production-2595.up.railway.app
 */

const BASE_URL =
  'https://project-task-management-production-2595.up.railway.app'

// --- Types ---

export type UserRole = 'ADMIN' | 'DEVELOPER'

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  createdAt?: string
  isActive?: boolean
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse {
  success: boolean
  data: {
    user: User
    tokens: AuthTokens
  }
}

export interface Project {
  id: number
  name: string
  description: string | null
  createdBy: number
  createdAt: string
  deleted?: boolean
  deletedAt?: string | null
}

export interface ProjectWithTasks extends Project {
  tasks: Task[]
}

export interface TaskStatus {
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
}

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH'

export interface Task extends TaskStatus {
  id: number
  title: string
  description: string | null
  projectId: number
  assignedTo: number | null
  createdAt: string
  priority?: TaskPriority
  dueDate?: string | null
  deleted?: boolean
  deletedAt?: string | null
  assignedUserIds?: number[]
}

export interface PaginatedResponse<T> {
  success: boolean
  data: {
    [key: string]: T[] | any
    pagination: {
      currentPage: number
      limit: number
      totalRecords: number
      totalPages: number
      hasNextPage: boolean
      hasPrevPage: boolean
    }
  }
}

// --- API Client ---

let isRefreshing = false
let refreshPromise: Promise<boolean> | null = null

async function tryRefreshToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem('refreshToken')
  if (!refreshToken) return false

  try {
    const response = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })

    if (!response.ok) return false

    const res = await response.json()
    if (res?.data?.tokens?.accessToken) {
      localStorage.setItem('accessToken', res.data.tokens.accessToken)
      if (res.data.tokens.refreshToken) {
        localStorage.setItem('refreshToken', res.data.tokens.refreshToken)
      }
      return true
    }
  } catch {
    // refresh failed
  }
  return false
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  _isRetry = false,
): Promise<T> {
  const token = localStorage.getItem('accessToken')

  const headers = new Headers(options.headers || {})
  headers.set('Content-Type', 'application/json')
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  const contentType = response.headers.get('content-type')
  let data: any

  if (contentType && contentType.includes('application/json')) {
    data = await response.json()
  } else {
    const text = await response.text()
    data = { message: text || 'Non-JSON response received' }
  }

  // Handle 401: try refreshing the token once
  if (response.status === 401 && !_isRetry) {
    // Avoid multiple concurrent refresh calls
    if (!isRefreshing) {
      isRefreshing = true
      refreshPromise = tryRefreshToken().finally(() => {
        isRefreshing = false
        refreshPromise = null
      })
    }

    const refreshed = await (refreshPromise ?? tryRefreshToken())

    if (refreshed) {
      // Retry the original request with the new token
      return request<T>(endpoint, options, true)
    } else {
      // Refresh failed — clear auth and redirect to login
      localStorage.removeItem('user')
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('tm_auth')
      window.location.href = '/login'
      throw new Error('Session expired. Please log in again.')
    }
  }

  if (!response.ok) {
    throw new Error(data.message || 'API Request failed')
  }

  return data
}

function buildQuery(params: Record<string, any>) {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(
          typeof value === 'string' ? value : JSON.stringify(value),
        )}`,
    )
    .join('&')
  return query ? `?${query}` : ''
}

// --- API Functions ---

export const api = {
  // Auth
  auth: {
    register: (data: any): Promise<AuthResponse> =>
      request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    login: (data: any): Promise<AuthResponse> =>
      request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    refresh: (refreshToken: string): Promise<any> =>
      request('/api/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      }),

    requestOtp: (email: string): Promise<any> =>
      request('/api/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),

    verifyOtp: (email: string, otp: string): Promise<AuthResponse> =>
      request('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      }),

    logout: (refreshToken: string): Promise<any> =>
      request('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      }),
  },

  // Users
  users: {
    list: (page = 1, limit = 10): Promise<PaginatedResponse<User>> =>
      request(`/api/users?page=${page}&limit=${limit}`),

    get: (id: number): Promise<{ success: boolean; data: User }> =>
      request(`/api/users/${id}`),

    update: (id: number, data: Partial<Pick<User, 'name' | 'role'>>): Promise<any> =>
      request(`/api/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    delete: (id: number): Promise<any> =>
      request(`/api/users/${id}`, { method: 'DELETE' }),

    updateStatus: (id: number, isActive: boolean): Promise<any> =>
      request(`/api/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      }),
  },

  // Projects
  projects: {
    list: (page = 1, limit = 10): Promise<PaginatedResponse<Project>> =>
      request(`/api/projects?page=${page}&limit=${limit}`),

    listDeleted: (page = 1, limit = 10): Promise<PaginatedResponse<Project>> =>
      request(`/api/projects/deleted?page=${page}&limit=${limit}`),

    create: (data: {
      name: string
      description?: string
      createdBy: number
    }): Promise<any> =>
      request('/api/projects', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    get: (id: number): Promise<{ success: boolean; data: ProjectWithTasks }> =>
      request(`/api/projects/${id}`),

    update: (id: number, data: { name?: string; description?: string }): Promise<any> =>
      request(`/api/projects/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    delete: (id: number): Promise<any> =>
      request(`/api/projects/${id}`, { method: 'DELETE' }),
  },

  // Tasks
  tasks: {
    list: (
      options: {
        page?: number
        limit?: number
        projectId?: number
        status?: TaskStatus['status']
        assignedTo?: number
      } = {},
    ): Promise<PaginatedResponse<Task>> => {
      const { page = 1, limit = 10, projectId, status, assignedTo } = options
      const query = buildQuery({ page, limit, projectId, status, assignedTo })
      return request(`/api/tasks${query}`)
    },

    listDeleted: (page = 1, limit = 10): Promise<PaginatedResponse<Task>> =>
      request(`/api/tasks/deleted?page=${page}&limit=${limit}`),

    get: (id: number): Promise<{ success: boolean; data: Task }> =>
      request(`/api/tasks/${id}`),

    create: (data: {
      title: string
      description?: string | null
      status?: TaskStatus['status']
      priority?: TaskPriority
      dueDate?: string | null
      projectId: number
      assignedTo?: number
      assignedUserIds?: number[]
    }): Promise<any> => {
      const payload = {
        status: 'PENDING',
        priority: 'MEDIUM',
        ...data,
        assignedUserIds:
          data.assignedUserIds ??
          (data.assignedTo !== undefined ? [data.assignedTo] : undefined),
      }

      return request('/api/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    },

    update: (
      taskId: number,
      data: Partial<{
        title: string
        description: string | null
        status: TaskStatus['status']
        priority: TaskPriority
        dueDate: string | null
        projectId: number
        assignedUserIds: number[]
      }>,
    ): Promise<any> =>
      request(`/api/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    updateStatus: (
      taskId: number,
      status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED',
    ): Promise<any> =>
      request(`/api/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      }),

    delete: (taskId: number): Promise<any> =>
      request(`/api/tasks/${taskId}`, { method: 'DELETE' }),
  },

  // Internal helpers
  developer: {
    assignedTasks: (
      options: { page?: number; limit?: number; assignedTo?: number } = {},
    ): Promise<PaginatedResponse<Task>> => {
      const { page = 1, limit = 10, assignedTo } = options
      const query = buildQuery({ page, limit, assignedTo })
      return request(`/api/tasks${query}`)
    },
    getWorkableTasks: async (userId: number, email?: string): Promise<Task[]> => {
      const myId = Number(userId)
      const myEmail = email?.toLowerCase?.() ?? ''

      const isMine = (t: Task) => {
        const assignedToMatch = Number(t.assignedTo ?? -2) === myId
        const arrayMatch =
          Array.isArray(t.assignedUserIds) &&
          t.assignedUserIds.some((id: any) => Number(id) === myId)
        const assigneeObjMatch =
          Array.isArray((t as any).assignees) &&
          (t as any).assignees.some(
            (u: any) =>
              Number(u?.id ?? -2) === myId ||
              u?.email?.toLowerCase?.() === myEmail,
          )
        return assignedToMatch || arrayMatch || assigneeObjMatch
      }

      try {
        const projectsRes = await api.projects.list(1, 100)
        if (projectsRes.data.projects?.length > 0) {
          const projectDetails = await Promise.all(
            projectsRes.data.projects.map((p: Project) => api.projects.get(p.id))
          )
          const allTasks = projectDetails.flatMap(res => res.data.tasks || [])
          return allTasks.filter(isMine)
        }
      } catch (e) {
        // Fallback if projects list is restricted
      }

      try {
        const broad = await api.tasks.list({ page: 1, limit: 200 })
        return (broad.data.tasks || []).filter(isMine)
      } catch (e) {
        return []
      }
    }
  },
}
