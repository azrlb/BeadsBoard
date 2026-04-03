import { Search, X, ChevronDown } from 'lucide-react'
import clsx from 'clsx'
import type { IssueMeta, Priority } from '../../types/index.js'
import { PRIORITY_LABELS, PRIORITY_COLORS } from '../../types/index.js'
import type { Filters } from '../../store/useAppStore.js'

interface FilterBarProps {
  filters: Filters
  meta: IssueMeta | null
  onFilterChange: (filters: Partial<Filters>) => void
  onReset: () => void
  issueCount: number
}

const PRIORITIES: Priority[] = [0, 1, 2, 3]

export function FilterBar({ filters, meta, onFilterChange, onReset, issueCount }: FilterBarProps) {
  const hasActiveFilters = filters.search || filters.priority !== undefined || filters.label || filters.prefix || filters.status

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 bg-gray-850 border-b border-gray-700 flex-wrap">
      {/* Search */}
      <div className="relative flex-1 min-w-48 max-w-72">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onFilterChange({ search: e.target.value })}
          placeholder="Search issues..."
          className="w-full bg-gray-800 border border-gray-600 rounded-md pl-8 pr-3 py-1.5 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
        {filters.search && (
          <button onClick={() => onFilterChange({ search: '' })} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
            <X size={12} />
          </button>
        )}
      </div>

      {/* Priority filter */}
      <div className="flex items-center gap-1">
        {PRIORITIES.map((p) => (
          <button
            key={p}
            onClick={() => onFilterChange({ priority: filters.priority === p ? undefined : p })}
            className={clsx(
              'text-xs font-bold px-2 py-1 rounded transition-all',
              filters.priority === p
                ? PRIORITY_COLORS[p]
                : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
            )}
          >
            {PRIORITY_LABELS[p]}
          </button>
        ))}
      </div>

      {/* Label filter */}
      {meta && meta.labels.length > 0 && (
        <div className="relative">
          <select
            value={filters.label ?? ''}
            onChange={(e) => onFilterChange({ label: e.target.value || undefined })}
            className="appearance-none bg-gray-800 border border-gray-600 rounded-md pl-3 pr-7 py-1.5 text-sm text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">All Labels</option>
            {meta.labels.map((label) => (
              <option key={label} value={label}>{label}</option>
            ))}
          </select>
          <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
        </div>
      )}

      {/* Prefix filter */}
      {meta && meta.prefixes.length > 1 && (
        <div className="relative">
          <select
            value={filters.prefix ?? ''}
            onChange={(e) => onFilterChange({ prefix: e.target.value || undefined })}
            className="appearance-none bg-gray-800 border border-gray-600 rounded-md pl-3 pr-7 py-1.5 text-sm text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">All Projects</option>
            {meta.prefixes.map((prefix) => (
              <option key={prefix} value={prefix}>{prefix}</option>
            ))}
          </select>
          <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
        </div>
      )}

      {/* Issue count */}
      <span className="text-xs text-gray-500 ml-auto">
        {issueCount} {issueCount === 1 ? 'issue' : 'issues'}
      </span>

      {/* Reset */}
      {hasActiveFilters && (
        <button
          onClick={onReset}
          className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200 transition-colors"
        >
          <X size={12} />
          Clear
        </button>
      )}
    </div>
  )
}
