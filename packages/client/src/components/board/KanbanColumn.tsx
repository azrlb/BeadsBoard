import React, { useRef, useEffect } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { IssueCard } from './IssueCard.js'
import type { Issue } from '../../types/index.js'
import { STATUS_COLORS } from '../../types/index.js'
import type { DoneFilter } from './KanbanBoard.js'
import clsx from 'clsx'

interface KanbanColumnProps {
  status: string
  issues: Issue[]
  selectedId: string | null
  onSelectIssue: (id: string) => void
  isDragOver: boolean
  // Done column extras
  isDoneColumn?: boolean
  doneFilter?: DoneFilter
  hiddenDoneCount?: number
  onDoneFilterChange?: (filter: DoneFilter) => void
}

function formatStatusLabel(status: string): string {
  if (status === 'done') return 'Done'
  return status
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

const FILTER_LABELS: Record<DoneFilter, string> = {
  '24h': 'Last 24h',
  '7d': 'Last 7 days',
  'all': 'All time',
}

function DoneColumnHeader({
  count,
  hiddenCount,
  doneFilter,
  onDoneFilterChange,
}: {
  count: number
  hiddenCount: number
  doneFilter: DoneFilter
  onDoneFilterChange: (f: DoneFilter) => void
}) {
  const [open, setOpen] = React.useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    if (!open) return
    function handle(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [open])

  return (
    <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/10">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-sm text-gray-200 tracking-wide">Done</span>
        <span className="text-xs font-mono bg-gray-700/60 text-gray-400 rounded-full px-2 py-0.5 min-w-6 text-center">
          {count}
        </span>
      </div>

      {/* Filter dropdown */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setOpen((v) => !v)}
          title={hiddenCount > 0 ? `${hiddenCount} hidden — ${FILTER_LABELS[doneFilter]}` : FILTER_LABELS[doneFilter]}
          className={clsx(
            'flex items-center gap-1 text-xs rounded-md px-2 py-1 transition-colors',
            hiddenCount > 0
              ? 'bg-amber-900/50 text-amber-300 hover:bg-amber-800/60 border border-amber-700/50'
              : 'bg-gray-700/50 text-gray-400 hover:bg-gray-600/60'
          )}
        >
          {/* Clock icon */}
          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" />
            <path strokeLinecap="round" d="M12 6v6l4 2" />
          </svg>
          <span>{FILTER_LABELS[doneFilter]}</span>
          {hiddenCount > 0 && (
            <span className="bg-amber-700/60 rounded-full px-1 text-[10px] font-mono">{hiddenCount}</span>
          )}
          {/* chevron */}
          <svg className={clsx('w-3 h-3 transition-transform', open && 'rotate-180')} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {open && (
          <div className="absolute right-0 top-full mt-1 z-50 min-w-36 bg-gray-800 border border-gray-700 rounded-lg shadow-xl overflow-hidden">
            <div className="px-3 py-1.5 text-[10px] text-gray-500 font-semibold uppercase tracking-wider border-b border-gray-700">
              Show closed since
            </div>
            {(['24h', '7d', 'all'] as DoneFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => { onDoneFilterChange(f); setOpen(false) }}
                className={clsx(
                  'w-full text-left px-3 py-2 text-sm transition-colors',
                  doneFilter === f
                    ? 'bg-blue-600/30 text-blue-300'
                    : 'text-gray-300 hover:bg-gray-700'
                )}
              >
                {FILTER_LABELS[f]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function KanbanColumn({
  status,
  issues,
  selectedId,
  onSelectIssue,
  isDoneColumn = false,
  doneFilter = '7d',
  hiddenDoneCount = 0,
  onDoneFilterChange,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status })

  const colorClass = STATUS_COLORS[status] ?? 'bg-gray-800/50 border-gray-600'

  return (
    <div
      className={clsx(
        'flex flex-col min-w-72 w-72 rounded-xl border transition-colors duration-150',
        colorClass,
        isOver && 'ring-2 ring-blue-400 ring-offset-1 ring-offset-gray-900'
      )}
    >
      {/* Column header */}
      {isDoneColumn && onDoneFilterChange ? (
        <DoneColumnHeader
          count={issues.length}
          hiddenCount={hiddenDoneCount}
          doneFilter={doneFilter}
          onDoneFilterChange={onDoneFilterChange}
        />
      ) : (
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/10">
          <span className="font-semibold text-sm text-gray-200 tracking-wide">
            {formatStatusLabel(status)}
          </span>
          <span className="text-xs font-mono bg-gray-700/60 text-gray-400 rounded-full px-2 py-0.5 min-w-6 text-center">
            {issues.length}
          </span>
        </div>
      )}

      {/* Issue list */}
      <div ref={setNodeRef} className="flex-1 flex flex-col gap-2 p-2 overflow-y-auto">
        <SortableContext items={issues.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          {issues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              isSelected={issue.id === selectedId}
              onClick={() => onSelectIssue(issue.id)}
            />
          ))}
        </SortableContext>

        {issues.length === 0 && (
          <div className="flex-1 flex items-center justify-center py-8 text-gray-600 text-sm italic">
            Drop here
          </div>
        )}
      </div>
    </div>
  )
}
