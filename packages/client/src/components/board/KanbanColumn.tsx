import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { IssueCard } from './IssueCard.js'
import type { Issue } from '../../types/index.js'
import { STATUS_COLORS } from '../../types/index.js'
import clsx from 'clsx'

interface KanbanColumnProps {
  status: string
  issues: Issue[]
  selectedId: string | null
  onSelectIssue: (id: string) => void
  isDragOver: boolean
}

function formatStatusLabel(status: string): string {
  return status
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function KanbanColumn({ status, issues, selectedId, onSelectIssue }: KanbanColumnProps) {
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
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/10">
        <span className="font-semibold text-sm text-gray-200 tracking-wide">
          {formatStatusLabel(status)}
        </span>
        <span className="text-xs font-mono bg-gray-700/60 text-gray-400 rounded-full px-2 py-0.5 min-w-6 text-center">
          {issues.length}
        </span>
      </div>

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
