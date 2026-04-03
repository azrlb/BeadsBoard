import React, { useCallback, useEffect, useState } from 'react'
import { KanbanBoard, type DoneFilter } from './components/board/KanbanBoard.js'
import { FilterBar } from './components/filters/FilterBar.js'
import { Header } from './components/layout/Header.js'
import { ActivitySidebar } from './components/layout/ActivitySidebar.js'
import { IssueDetailPanel } from './components/issues/IssueDetailPanel.js'
import { useAppStore } from './store/useAppStore.js'
import { useIssues } from './hooks/useIssues.js'
import { updateIssue as apiUpdateIssue } from './services/api.js'
import { checkHealth } from './services/api.js'
import type { Issue } from './types/index.js'

export default function App() {
  const store = useAppStore()
  // Memoize actions object — new object literal every render would cause infinite re-fetch loop
  const stableActions = React.useMemo(() => ({
    setIssues: store.setIssues,
    setMeta: store.setMeta,
    updateIssueLocal: store.updateIssueLocal,
    setLoading: store.setLoading,
    setError: store.setError,
  }), [store.setIssues, store.setMeta, store.updateIssueLocal, store.setLoading, store.setError])

  const { loadIssues } = useIssues({
    filters: store.filters,
    currentDatabase: store.currentDatabase,
    actions: stableActions,
  })

  const [showActivity, setShowActivity] = useState(false)
  const [doneFilter, setDoneFilter] = useState<DoneFilter>('7d')
  const selectedIssue = store.issues.find((i) => i.id === store.selectedIssueId) ?? null

  // On mount — detect current database from health check
  useEffect(() => {
    checkHealth()
      .then((health) => {
        if (health.database) {
          store.setCurrentDatabase(health.database)
        }
      })
      .catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleDatabaseSwitch = useCallback((db: string) => {
    store.setCurrentDatabase(db)
    store.setSelectedIssueId(null)
  }, [store])

  const handleMoveIssue = useCallback(
    async (id: string, newStatus: string) => {
      store.moveIssue(id, newStatus)
      try {
        await apiUpdateIssue(id, { status: newStatus })
      } catch {
        // Revert on failure
        void loadIssues()
      }
    },
    [store, loadIssues]
  )

  const handleUpdateIssue = useCallback(
    async (id: string, updates: Partial<Issue>) => {
      store.updateIssueLocal(id, updates)
      try {
        await apiUpdateIssue(id, updates)
      } catch {
        void loadIssues()
      }
    },
    [store, loadIssues]
  )

  const statuses = store.meta?.statuses ?? ['open', 'in-progress', 'review', 'done', 'closed']

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-100 overflow-hidden">
      <Header
        currentDatabase={store.currentDatabase}
        onDatabaseSwitch={handleDatabaseSwitch}
      />

      <FilterBar
        filters={store.filters}
        meta={store.meta}
        onFilterChange={store.setFilters}
        onReset={store.resetFilters}
        issueCount={store.issues.length}
      />

      {/* Error banner */}
      {store.error && (
        <div className="px-4 py-2 bg-red-900/40 border-b border-red-800 text-red-300 text-sm flex items-center justify-between">
          <span>{store.error}</span>
          <button onClick={() => store.setError(null)} className="text-red-400 hover:text-red-200 ml-4">✕</button>
        </div>
      )}

      {/* No database state */}
      {!store.currentDatabase && (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 text-gray-500">
          <div className="text-5xl">🗂</div>
          <div>
            <p className="text-lg font-semibold text-gray-300">No database connected</p>
            <p className="text-sm mt-1">Start dolt sql-server, then select a database from the header.</p>
            <code className="block mt-3 text-xs bg-gray-800 px-4 py-2 rounded font-mono text-green-400">
              cd /your/project && dolt sql-server
            </code>
          </div>
        </div>
      )}

      {/* Main content area */}
      {store.currentDatabase && (
        <div className="flex-1 flex overflow-hidden">
          {/* Board */}
          <div className="flex-1 overflow-hidden flex flex-col">
            {store.loading && store.issues.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-gray-600 border-t-blue-400 rounded-full animate-spin" />
                  Loading issues...
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-hidden pt-3">
                <KanbanBoard
                  issues={store.issues}
                  statuses={statuses}
                  selectedId={store.selectedIssueId}
                  onSelectIssue={store.setSelectedIssueId}
                  onMoveIssue={(id, status) => void handleMoveIssue(id, status)}
                  loading={store.loading}
                  doneFilter={doneFilter}
                  onDoneFilterChange={setDoneFilter}
                />
              </div>
            )}
          </div>

          {/* Issue detail panel */}
          {selectedIssue && (
            <IssueDetailPanel
              issue={selectedIssue}
              allIssues={store.issues}
              onClose={() => store.setSelectedIssueId(null)}
              onUpdate={(id, updates) => void handleUpdateIssue(id, updates)}
            />
          )}

          {/* Activity sidebar (toggle) */}
          {showActivity && <ActivitySidebar />}
        </div>
      )}

      {/* Bottom status bar */}
      <div className="flex items-center justify-between px-4 py-1 bg-gray-900 border-t border-gray-800 text-xs text-gray-600">
        <span>
          {store.currentDatabase ? `${store.currentDatabase}` : 'Not connected'}
          {store.loading && ' · Syncing...'}
        </span>
        <button
          onClick={() => setShowActivity((v) => !v)}
          className="hover:text-gray-400 transition-colors"
        >
          {showActivity ? 'Hide Activity' : 'Show Activity'}
        </button>
      </div>
    </div>
  )
}
