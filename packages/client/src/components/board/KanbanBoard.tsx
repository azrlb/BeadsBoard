import React, { useMemo } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCorners,
  useSensor,
  useSensors,
  PointerSensor,
  KeyboardSensor,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { KanbanColumn } from './KanbanColumn.js'
import { IssueCard } from './IssueCard.js'
import type { Issue } from '../../types/index.js'
import { DONE_COLUMN_ID, DONE_STATUSES, CANONICAL_COLUMNS } from '../../types/index.js'

interface KanbanBoardProps {
  issues: Issue[]
  statuses: string[]
  selectedId: string | null
  onSelectIssue: (id: string) => void
  onMoveIssue: (id: string, newStatus: string) => void
  loading: boolean
  doneFilter: DoneFilter
  onDoneFilterChange: (filter: DoneFilter) => void
}

export type DoneFilter = '24h' | '7d' | 'all'

/** Returns true if the issue should be visible given the doneFilter.
 *  Date.now() is called fresh each time — no stale closure risk. */
function isDoneVisible(issue: Issue, filter: DoneFilter): boolean {
  if (!DONE_STATUSES.has(issue.status)) return true
  if (filter === 'all') return true
  const updatedAt = new Date(issue.updated_at).getTime()
  const now = Date.now()
  if (filter === '24h') return now - updatedAt <= 24 * 60 * 60 * 1000
  // filter === '7d'
  return now - updatedAt <= 7 * 24 * 60 * 60 * 1000
}

export function KanbanBoard({
  issues,
  statuses,
  selectedId,
  onSelectIssue,
  onMoveIssue,
  loading,
  doneFilter,
  onDoneFilterChange,
}: KanbanBoardProps) {
  const [draggedId, setDraggedId] = React.useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // Build column list:
  //   1. Start with canonical columns that appear in the data (or are standard)
  //   2. Map 'done' and 'closed' both → DONE_COLUMN_ID (single Done column)
  //   3. Add any unknown statuses at the end (sorted)
  const columnIds = useMemo(() => {
    const rawStatuses = new Set(statuses)

    // Add statuses observed in issues too (in case meta is stale)
    for (const issue of issues) rawStatuses.add(issue.status)

    // Resolve each raw status to a column id
    const resolved = new Set<string>()
    for (const s of rawStatuses) {
      if (DONE_STATUSES.has(s)) {
        resolved.add(DONE_COLUMN_ID)
      } else {
        resolved.add(s)
      }
    }

    // Sort: canonical columns first (in order), then unknowns alphabetically
    const canonicalSet = new Set(CANONICAL_COLUMNS)
    const known = CANONICAL_COLUMNS.filter((c) => resolved.has(c))
    const unknown = [...resolved].filter((c) => !canonicalSet.has(c)).sort()
    return [...known, ...unknown]
  }, [statuses, issues])

  // Map column ids → issues, merging done+closed into Done column
  const issuesByColumn = useMemo(() => {
    const map = new Map<string, Issue[]>()
    for (const col of columnIds) map.set(col, [])

    for (const issue of issues) {
      // Filter Done column by time
      if (DONE_STATUSES.has(issue.status) && !isDoneVisible(issue, doneFilter)) continue

      const colId = DONE_STATUSES.has(issue.status) ? DONE_COLUMN_ID : issue.status
      if (!map.has(colId)) map.set(colId, [])
      map.get(colId)!.push(issue)
    }

    // Sort each column by priority then id
    for (const [, col] of map) {
      col.sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))
    }
    return map
  }, [issues, columnIds, doneFilter])

  const draggedIssue = draggedId ? issues.find((i) => i.id === draggedId) : null

  function handleDragStart(event: DragStartEvent) {
    setDraggedId(String(event.active.id))
  }

  function handleDragEnd(event: DragEndEvent) {
    setDraggedId(null)
    const { active, over } = event
    if (!over) return
    const issueId = String(active.id)
    const overId = String(over.id)
    // Determine target column — normalise raw status through DONE_STATUSES mapping
    const rawTarget = columnIds.includes(overId)
      ? overId
      : issues.find((i) => i.id === overId)?.status
    if (!rawTarget) return
    // Normalise: any DONE_STATUS (done or closed) maps to DONE_COLUMN_ID
    const targetColumn = DONE_STATUSES.has(rawTarget) ? DONE_COLUMN_ID : rawTarget
    // Write canonical status back: dropping into Done column writes 'done'
    const targetStatus = targetColumn === DONE_COLUMN_ID ? 'done' : targetColumn
    const currentIssue = issues.find((i) => i.id === issueId)
    if (currentIssue && currentIssue.status !== targetStatus) {
      onMoveIssue(issueId, targetStatus)
    }
  }

  if (!loading && issues.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <p>No issues found. Connect to a Dolt database to get started.</p>
      </div>
    )
  }

  // Count of done issues hidden by filter
  const totalDone = issues.filter((i) => DONE_STATUSES.has(i.status)).length
  const visibleDone = issuesByColumn.get(DONE_COLUMN_ID)?.length ?? 0
  const hiddenDoneCount = totalDone - visibleDone

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 h-full overflow-x-auto pb-4 px-4">
        {[...issuesByColumn.entries()].map(([colId, columnIssues]) => (
          <KanbanColumn
            key={colId}
            status={colId}
            issues={columnIssues}
            selectedId={selectedId}
            onSelectIssue={onSelectIssue}
            isDragOver={false}
            isDoneColumn={colId === DONE_COLUMN_ID}
            doneFilter={doneFilter}
            hiddenDoneCount={colId === DONE_COLUMN_ID ? hiddenDoneCount : 0}
            onDoneFilterChange={onDoneFilterChange}
          />
        ))}
      </div>
      <DragOverlay>
        {draggedIssue ? (
          <IssueCard
            issue={draggedIssue}
            isSelected={false}
            onClick={() => {}}
            isDragging
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
