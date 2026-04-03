import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Link2, AlertCircle } from 'lucide-react'
import clsx from 'clsx'
import type { Issue, Priority } from '../../types/index.js'
import { PRIORITY_LABELS, PRIORITY_COLORS, PRIORITY_BORDER_COLORS } from '../../types/index.js'

interface IssueCardProps {
  issue: Issue
  isSelected: boolean
  onClick: () => void
  isDragging?: boolean
}

export function IssueCard({ issue, isSelected, onClick, isDragging = false }: IssueCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging: isSortableDragging } =
    useSortable({ id: issue.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const priority = issue.priority as Priority
  const borderColor = PRIORITY_BORDER_COLORS[priority] ?? 'border-l-gray-500'
  const priorityBadge = PRIORITY_LABELS[priority] ?? `P${issue.priority}`
  const priorityBg = PRIORITY_COLORS[priority] ?? 'bg-gray-500 text-white'

  const isBlocked = issue.blocked_by.length > 0

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={clsx(
        'group relative bg-gray-800 rounded-lg border border-gray-700 border-l-4 p-3 cursor-pointer',
        'transition-all duration-100 hover:border-gray-500 hover:bg-gray-750',
        'select-none',
        borderColor,
        isSelected && 'ring-2 ring-blue-500 border-gray-600 bg-gray-750',
        (isDragging || isSortableDragging) && 'opacity-40 ring-2 ring-blue-400'
      )}
    >
      {/* ID + Priority badge */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-xs font-mono text-gray-500">{issue.id}</span>
        <div className="flex items-center gap-1">
          {isBlocked && (
            <AlertCircle size={12} className="text-red-400" aria-label={`Blocked by: ${issue.blocked_by.join(', ')}`} />
          )}
          {issue.blocks.length > 0 && (
            <Link2 size={12} className="text-orange-400" aria-label={`Blocks: ${issue.blocks.join(', ')}`} />
          )}
          <span className={clsx('text-xs font-bold px-1.5 py-0.5 rounded', priorityBg)}>
            {priorityBadge}
          </span>
        </div>
      </div>

      {/* Title */}
      <p className="text-sm text-gray-200 leading-snug font-medium line-clamp-2">{issue.title}</p>

      {/* Labels */}
      {issue.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {issue.labels.slice(0, 3).map((label) => (
            <span
              key={label}
              className="text-xs bg-gray-700 text-gray-400 rounded px-1.5 py-0.5"
            >
              {label}
            </span>
          ))}
          {issue.labels.length > 3 && (
            <span className="text-xs text-gray-500">+{issue.labels.length - 3}</span>
          )}
        </div>
      )}

      {/* Type badge */}
      {issue.type && issue.type !== 'feature' && (
        <div className="mt-1.5">
          <span className="text-xs text-gray-500 italic">{issue.type}</span>
        </div>
      )}
    </div>
  )
}
