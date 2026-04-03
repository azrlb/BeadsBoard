import { useState, useEffect } from 'react'
import { X, Clock, Tag, AlertCircle, Link2, ChevronDown } from 'lucide-react'
import clsx from 'clsx'
import type { Issue, Priority } from '../../types/index.js'
import { PRIORITY_LABELS, PRIORITY_COLORS } from '../../types/index.js'
import type { ActivityEvent } from '../../types/index.js'
import { fetchIssueActivity } from '../../services/api.js'

interface IssueDetailPanelProps {
  issue: Issue
  allIssues: Issue[]
  onClose: () => void
  onUpdate: (id: string, updates: Partial<Issue>) => void
}

const PRIORITIES: Priority[] = [0, 1, 2, 3]
const STATUS_OPTIONS = ['open', 'in-progress', 'review', 'done', 'closed']

export function IssueDetailPanel({ issue, allIssues, onClose, onUpdate }: IssueDetailPanelProps) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(issue.title)
  const [editingDesc, setEditingDesc] = useState(false)
  const [descDraft, setDescDraft] = useState(issue.description ?? '')
  const [activity, setActivity] = useState<ActivityEvent[]>([])
  const [activeTab, setActiveTab] = useState<'details' | 'graph' | 'activity'>('details')

  useEffect(() => {
    setTitleDraft(issue.title)
    setDescDraft(issue.description ?? '')
  }, [issue.id, issue.title, issue.description])

  useEffect(() => {
    if (activeTab === 'activity') {
      fetchIssueActivity(issue.id)
        .then(setActivity)
        .catch(() => setActivity([]))
    }
  }, [activeTab, issue.id])

  function saveTitle() {
    if (titleDraft.trim() && titleDraft !== issue.title) {
      onUpdate(issue.id, { title: titleDraft.trim() })
    }
    setEditingTitle(false)
  }

  function saveDesc() {
    if (descDraft !== (issue.description ?? '')) {
      onUpdate(issue.id, { description: descDraft || null })
    }
    setEditingDesc(false)
  }

  const blockedByIssues = allIssues.filter((i) => issue.blocked_by.includes(i.id))
  const blocksIssues = allIssues.filter((i) => issue.blocks.includes(i.id))

  return (
    <div className="flex flex-col h-full bg-gray-900 border-l border-gray-700 w-96 min-w-96">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-gray-500">{issue.id}</span>
          <span className={clsx('text-xs font-bold px-1.5 py-0.5 rounded', PRIORITY_COLORS[issue.priority as Priority] ?? 'bg-gray-500 text-white')}>
            {PRIORITY_LABELS[issue.priority as Priority] ?? `P${issue.priority}`}
          </span>
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
          <X size={16} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        {(['details', 'graph', 'activity'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={clsx(
              'flex-1 py-2 text-xs font-medium capitalize transition-colors',
              activeTab === tab
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-gray-500 hover:text-gray-300'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'details' && (
          <div className="p-4 flex flex-col gap-4">
            {/* Title */}
            <div>
              {editingTitle ? (
                <div className="flex flex-col gap-2">
                  <input
                    autoFocus
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={saveTitle}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') setEditingTitle(false) }}
                    className="w-full bg-gray-800 border border-blue-500 rounded px-2 py-1.5 text-sm text-gray-100 focus:outline-none"
                  />
                </div>
              ) : (
                <h2
                  onClick={() => setEditingTitle(true)}
                  className="text-base font-semibold text-gray-100 cursor-text hover:text-white leading-snug"
                  title="Click to edit"
                >
                  {issue.title}
                </h2>
              )}
            </div>

            {/* Status + Priority quick-edit */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Status</label>
                <div className="relative">
                  <select
                    value={issue.status}
                    onChange={(e) => onUpdate(issue.id, { status: e.target.value })}
                    className="w-full appearance-none bg-gray-800 border border-gray-600 rounded px-2 pr-7 py-1.5 text-xs text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Priority</label>
                <div className="relative">
                  <select
                    value={issue.priority}
                    onChange={(e) => onUpdate(issue.id, { priority: parseInt(e.target.value, 10) })}
                    className="w-full appearance-none bg-gray-800 border border-gray-600 rounded px-2 pr-7 py-1.5 text-xs text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
                  </select>
                  <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Description</label>
              {editingDesc ? (
                <textarea
                  autoFocus
                  value={descDraft}
                  onChange={(e) => setDescDraft(e.target.value)}
                  onBlur={saveDesc}
                  rows={6}
                  className="w-full bg-gray-800 border border-blue-500 rounded px-2 py-1.5 text-sm text-gray-200 focus:outline-none resize-y font-mono text-xs"
                />
              ) : (
                <div
                  onClick={() => setEditingDesc(true)}
                  className={clsx(
                    'min-h-16 rounded px-2 py-1.5 text-sm cursor-text border border-transparent hover:border-gray-600 transition-colors',
                    issue.description ? 'text-gray-300' : 'text-gray-600 italic'
                  )}
                >
                  {issue.description ?? 'Click to add description...'}
                </div>
              )}
            </div>

            {/* Labels */}
            {issue.labels.length > 0 && (
              <div>
                <label className="text-xs text-gray-500 mb-1.5 block flex items-center gap-1">
                  <Tag size={11} /> Labels
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {issue.labels.map((label) => (
                    <span key={label} className="text-xs bg-gray-700 text-gray-300 rounded px-2 py-0.5">
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Dependencies */}
            {(blockedByIssues.length > 0 || blocksIssues.length > 0) && (
              <div className="flex flex-col gap-2">
                {blockedByIssues.length > 0 && (
                  <div>
                    <label className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                      <AlertCircle size={11} className="text-red-400" /> Blocked by
                    </label>
                    {blockedByIssues.map((dep) => (
                      <div key={dep.id} className="text-xs text-gray-400 bg-gray-800 rounded px-2 py-1 mb-1 border border-red-900/40">
                        <span className="font-mono text-gray-500">{dep.id}</span> — {dep.title}
                      </div>
                    ))}
                    {issue.blocked_by.filter((id) => !allIssues.find((i) => i.id === id)).map((id) => (
                      <div key={id} className="text-xs text-gray-600 font-mono px-2 py-1">{id}</div>
                    ))}
                  </div>
                )}
                {blocksIssues.length > 0 && (
                  <div>
                    <label className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                      <Link2 size={11} className="text-orange-400" /> Blocks
                    </label>
                    {blocksIssues.map((dep) => (
                      <div key={dep.id} className="text-xs text-gray-400 bg-gray-800 rounded px-2 py-1 mb-1 border border-orange-900/40">
                        <span className="font-mono text-gray-500">{dep.id}</span> — {dep.title}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Timestamps */}
            <div className="flex flex-col gap-1 pt-2 border-t border-gray-700/50">
              <div className="flex items-center gap-1.5 text-xs text-gray-600">
                <Clock size={11} />
                Created: {new Date(issue.created_at).toLocaleString()}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-600">
                <Clock size={11} />
                Updated: {new Date(issue.updated_at).toLocaleString()}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'graph' && (
          <DependencyMiniGraph issue={issue} allIssues={allIssues} />
        )}

        {activeTab === 'activity' && (
          <ActivityFeed events={activity} />
        )}
      </div>
    </div>
  )
}

// Mini dependency graph for the detail panel
function DependencyMiniGraph({ issue, allIssues }: { issue: Issue; allIssues: Issue[] }) {
  const related = new Set([issue.id, ...issue.blocked_by, ...issue.blocks])
  const nodes = allIssues.filter((i) => related.has(i.id))

  if (related.size <= 1) {
    return (
      <div className="flex items-center justify-center h-32 text-gray-600 text-sm p-4">
        No dependencies for this issue.
      </div>
    )
  }

  return (
    <div className="p-4">
      <p className="text-xs text-gray-500 mb-3">Dependency connections</p>
      <div className="flex flex-col gap-2">
        {issue.blocked_by.map((depId) => {
          const dep = nodes.find((n) => n.id === depId)
          return (
            <div key={depId} className="flex items-center gap-2 text-xs">
              <span className="font-mono text-red-400 bg-red-900/20 rounded px-1.5 py-0.5">{depId}</span>
              <span className="text-gray-600">→ blocks →</span>
              <span className="font-mono text-blue-400 bg-blue-900/20 rounded px-1.5 py-0.5">{issue.id}</span>
              {dep && <span className="text-gray-500 truncate">{dep.title}</span>}
            </div>
          )
        })}
        {issue.blocks.map((depId) => {
          const dep = nodes.find((n) => n.id === depId)
          return (
            <div key={depId} className="flex items-center gap-2 text-xs">
              <span className="font-mono text-blue-400 bg-blue-900/20 rounded px-1.5 py-0.5">{issue.id}</span>
              <span className="text-gray-600">→ blocks →</span>
              <span className="font-mono text-orange-400 bg-orange-900/20 rounded px-1.5 py-0.5">{depId}</span>
              {dep && <span className="text-gray-500 truncate">{dep.title}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ActivityFeed({ events }: { events: ActivityEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-gray-600 text-sm p-4">
        No activity recorded.
      </div>
    )
  }
  return (
    <div className="p-4 flex flex-col gap-2">
      {events.map((event) => (
        <div key={event.id} className="text-xs border-l-2 border-gray-700 pl-3 py-1">
          <div className="text-gray-400">
            <span className="font-medium text-gray-300">{event.event_type}</span>
            {event.field && <span className="text-gray-500"> on {event.field}</span>}
          </div>
          {event.old_value && event.new_value && (
            <div className="text-gray-600 mt-0.5">
              <span className="line-through">{event.old_value}</span>
              {' → '}
              <span className="text-gray-400">{event.new_value}</span>
            </div>
          )}
          <div className="text-gray-600 mt-0.5">{new Date(event.created_at).toLocaleString()}</div>
        </div>
      ))}
    </div>
  )
}
