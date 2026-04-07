export type Role = "ADMIN" | "DEVELOPER";

export type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt?: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthData {
  user: User;
  tokens: Tokens;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  createdBy: number;
  createdAt: string;
}

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  projectId: number;
  assignedTo: number;
  createdAt: string;
}

export interface Pagination {
  currentPage: number;
  limit: number;
  totalRecords: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}
