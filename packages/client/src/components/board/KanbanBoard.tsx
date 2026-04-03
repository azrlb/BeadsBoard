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
import { STATUS_ORDER } from '../../types/index.js'

interface KanbanBoardProps {
  issues: Issue[]
  statuses: string[]
  selectedId: string | null
  onSelectIssue: (id: string) => void
  onMoveIssue: (id: string, newStatus: string) => void
  loading: boolean
}

export function KanbanBoard({
  issues,
  statuses,
  selectedId,
  onSelectIssue,
  onMoveIssue,
  loading,
}: KanbanBoardProps) {
  const [draggedId, setDraggedId] = React.useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // Sort statuses by known order, unknown statuses go at end alphabetically
  const sortedStatuses = useMemo(() => {
    const known = statuses.filter((s) => s in STATUS_ORDER).sort((a, b) => STATUS_ORDER[a]! - STATUS_ORDER[b]!)
    const unknown = statuses.filter((s) => !(s in STATUS_ORDER)).sort()
    return [...known, ...unknown]
  }, [statuses])

  const issuesByStatus = useMemo(() => {
    const map = new Map<string, Issue[]>()
    for (const status of sortedStatuses) {
      map.set(status, [])
    }
    for (const issue of issues) {
      const col = map.get(issue.status)
      if (col) col.push(issue)
      else {
        // Status not in known list — add dynamically
        if (!map.has(issue.status)) map.set(issue.status, [])
        map.get(issue.status)!.push(issue)
      }
    }
    // Sort each column by priority then by id
    for (const [, col] of map) {
      col.sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))
    }
    return map
  }, [issues, sortedStatuses])

  const draggedIssue = draggedId ? issues.find((i) => i.id === draggedId) : null

  function handleDragStart(event: DragStartEvent) {
    setDraggedId(String(event.active.id))
  }

  function handleDragEnd(event: DragEndEvent) {
    setDraggedId(null)
    const { active, over } = event
    if (!over) return
    const issueId = String(active.id)
    // over.id is either a column id (status string) or an issue id
    const overId = String(over.id)
    // Determine the target column
    const targetStatus = sortedStatuses.includes(overId)
      ? overId
      : issues.find((i) => i.id === overId)?.status
    if (!targetStatus) return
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

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 h-full overflow-x-auto pb-4 px-4">
        {[...issuesByStatus.entries()].map(([status, columnIssues]) => (
          <KanbanColumn
            key={status}
            status={status}
            issues={columnIssues}
            selectedId={selectedId}
            onSelectIssue={onSelectIssue}
            isDragOver={false}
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
