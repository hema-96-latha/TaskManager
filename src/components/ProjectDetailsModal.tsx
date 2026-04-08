import React from 'react'
import { Button } from './ui'
import type { ProjectWithTasks, User, Task } from '../lib/api'

interface ProjectDetailsModalProps {
    isOpen: boolean
    onClose: () => void
    loading: boolean
    projectDetail: ProjectWithTasks | null
    users: User[]
}

export const ProjectDetailsModal = ({
    isOpen,
    onClose,
    loading,
    projectDetail,
    users,
}: ProjectDetailsModalProps) => {
    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-[var(--surface)] w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[2.5rem] shadow-2xl border border-[var(--line)] relative animate-in zoom-in-95 duration-300 shadow-[0_0_100px_rgba(0,0,0,0.1)]">
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 h-10 w-10 rounded-full flex items-center justify-center bg-white/50 hover:bg-white text-[var(--ink)] font-black text-xl transition-all z-10"
                >
                    ×
                </button>

                {loading ? (
                    <div className="p-20 text-center">
                        <div className="animate-pulse inline-block h-8 w-8 rounded-full bg-[var(--aqua)] opacity-20" />
                        <p className="mt-4 text-xs font-black uppercase text-[var(--ink-soft)] tracking-widest">
                            Hydrating Details
                        </p>
                    </div>
                ) : projectDetail ? (
                    <div className="p-8 md:p-12">
                        <header className="mb-10">
                            <p className="island-kicker mb-2 text-[var(--brand)]">
                                Project Explorer
                            </p>
                            <h2 className="text-4xl md:text-5xl font-black text-[var(--ink)] leading-[1.1] mb-6">
                                {projectDetail.name}
                            </h2>
                            <div className="flex flex-wrap items-center gap-6">
                                <div className="flex items-center gap-3 bg-white/50 px-4 py-3 rounded-2xl border border-[var(--line)]">
                                    <div className="text-right">
                                        <p className="text-[9px] font-black uppercase text-[var(--ink-soft)] opacity-40 mb-0.5">
                                            Assigned By
                                        </p>
                                        <p className="text-sm font-bold text-[var(--ink)]">
                                            {users.find((u) => u.id === projectDetail.createdBy)?.name ||
                                                'Admin'}
                                        </p>
                                    </div>
                                    <div className="h-10 w-10 rounded-xl bg-[var(--aqua)]/10 flex items-center justify-center font-black text-[var(--aqua)]">
                                        {(
                                            users.find((u) => u.id === projectDetail.createdBy)?.name ||
                                            'A'
                                        ).charAt(0)}
                                    </div>
                                </div>
                                <div className="px-4 py-2">
                                    <p className="text-[9px] font-black uppercase text-[var(--ink-soft)] opacity-40 mb-0.5">
                                        Launch Date
                                    </p>
                                    <p className="text-sm font-bold text-[var(--ink)]">
                                        {new Date(projectDetail.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                            <p className="text-base text-[var(--ink-soft)] mt-8 leading-relaxed max-w-2xl italic border-l-2 border-[var(--aqua)] pl-6">
                                {projectDetail.description ||
                                    'No additional summary provided for this project.'}
                            </p>
                        </header>

                        <div className="space-y-6">
                            <h3 className="island-kicker text-[11px] uppercase font-black text-[var(--ink-soft)] flex items-center gap-2 mb-4">
                                <span className="h-2 w-2 rounded-full bg-[var(--aqua)] animate-pulse" />
                                Task Manifest ({projectDetail.tasks?.length || 0})
                            </h3>

                            <div className="grid gap-4">
                                {projectDetail.tasks && projectDetail.tasks.length > 0 ? (
                                    projectDetail.tasks.map((task: Task, idx) => (
                                        <div
                                            key={task.id}
                                            className="bg-white/40 p-5 rounded-[2rem] border border-[var(--line)] flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:bg-white transition-all shadow-sm"
                                            style={{ animationDelay: `${idx * 50}ms` }}
                                        >
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1.5">
                                                    <span
                                                        className={`text-[8px] font-black px-1.5 py-0.5 rounded leading-none ${task.status === 'COMPLETED'
                                                            ? 'bg-green-100 text-green-700'
                                                            : task.status === 'IN_PROGRESS'
                                                                ? 'bg-blue-100 text-blue-700'
                                                                : 'bg-orange-100 text-orange-700'
                                                            }`}
                                                    >
                                                        {task.status.replace('_', ' ')}
                                                    </span>
                                                    <span className="text-[9px] font-bold text-[var(--ink-soft)] opacity-30">
                                                        ID #{task.id}
                                                    </span>
                                                </div>
                                                <h4 className="text-base font-bold text-[var(--ink)]">
                                                    {task.title}
                                                </h4>
                                                <p className="text-xs text-[var(--ink-soft)] mt-1 line-clamp-1">
                                                    {task.description || '---'}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-6">
                                                <div className="text-right">
                                                    <p className="text-[8px] font-black uppercase text-[var(--ink-soft)] opacity-40">
                                                        Contributor
                                                    </p>
                                                    <p className="text-xs font-bold text-[var(--ink)]">
                                                        {users.find((u) => u.id === task.assignedTo)?.name ||
                                                            'Unassigned'}
                                                    </p>
                                                </div>
                                                <div className="text-right min-w-[60px]">
                                                    <p className="text-[8px] font-black uppercase text-[var(--ink-soft)] opacity-40">
                                                        Priority
                                                    </p>
                                                    <p
                                                        className={`text-xs font-black ${task.priority === 'HIGH'
                                                            ? 'text-red-500'
                                                            : 'text-[var(--ink)]'
                                                            }`}
                                                    >
                                                        {task.priority || 'MED'}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-10 opacity-30 italic text-sm">
                                        No tasks assigned to this project yet.
                                    </div>
                                )}
                            </div>
                        </div>

                        <footer className="mt-12 pt-8 border-t border-[var(--line)] flex justify-end">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onClose}
                            >
                                Close Explorer
                            </Button>
                        </footer>
                    </div>
                ) : null}
            </div>
        </div>
    )
}