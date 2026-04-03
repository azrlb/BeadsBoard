import { useState, useEffect } from 'react'
import { Database, ChevronDown, RefreshCw, AlertTriangle, CheckCircle } from 'lucide-react'
import clsx from 'clsx'
import { fetchDatabases, switchDatabase, checkHealth } from '../../services/api.js'
import type { DatabasesResponse } from '../../types/index.js'

interface HeaderProps {
  currentDatabase: string | null
  onDatabaseSwitch: (db: string) => void
}

export function Header({ currentDatabase, onDatabaseSwitch }: HeaderProps) {
  const [dbData, setDbData] = useState<DatabasesResponse | null>(null)
  const [showDbPicker, setShowDbPicker] = useState(false)
  const [healthStatus, setHealthStatus] = useState<'ok' | 'degraded' | 'unknown'>('unknown')
  const [switching, setSwitching] = useState(false)

  useEffect(() => {
    loadData()
    // Refresh health every 60s
    const interval = setInterval(loadData, 60_000)
    return () => clearInterval(interval)
  }, [currentDatabase])

  async function loadData() {
    // Fetch health and databases independently so one failure doesn't block the other
    const [healthResult, dbResult] = await Promise.allSettled([
      checkHealth(),
      fetchDatabases(),
    ])

    if (healthResult.status === 'fulfilled') {
      setHealthStatus(healthResult.value.db_connected ? 'ok' : 'degraded')
    } else {
      setHealthStatus('degraded')
    }

    if (dbResult.status === 'fulfilled') {
      setDbData(dbResult.value)
    }
  }

  async function handleSwitch(db: string) {
    if (db === currentDatabase) { setShowDbPicker(false); return }
    setSwitching(true)
    try {
      await switchDatabase(db)
      onDatabaseSwitch(db)
    } catch (err) {
      console.error('Failed to switch database:', err)
    } finally {
      setSwitching(false)
      setShowDbPicker(false)
    }
  }

  return (
    <header className="flex items-center gap-4 px-4 py-2.5 bg-gray-900 border-b border-gray-700 flex-shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 font-bold text-gray-100">
        <div className="w-7 h-7 bg-blue-600 rounded flex items-center justify-center text-xs font-black">
          BB
        </div>
        <span className="text-sm tracking-wide">BeadsBoard</span>
      </div>

      {/* DB Switcher */}
      <div className="relative ml-2">
        <button
          onClick={() => setShowDbPicker((v) => !v)}
          className={clsx(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-sm transition-colors',
            'bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-750 hover:text-gray-100'
          )}
        >
          <Database size={13} />
          <span className="max-w-40 truncate">
            {switching ? 'Switching...' : (currentDatabase ?? 'Select database')}
          </span>
          <ChevronDown size={12} className="text-gray-500" />
        </button>

        {showDbPicker && dbData && (
          <div className="absolute top-full mt-1 left-0 z-50 bg-gray-800 border border-gray-600 rounded-lg shadow-xl min-w-48 overflow-hidden">
            <div className="px-3 py-1.5 text-xs text-gray-500 border-b border-gray-700">
              Dolt Databases
            </div>
            {dbData.databases.length === 0 ? (
              <div className="px-3 py-3 text-xs text-gray-500">
                No databases found. Is dolt sql-server running?
              </div>
            ) : (
              dbData.databases.map((db) => (
                <button
                  key={db}
                  onClick={() => void handleSwitch(db)}
                  className={clsx(
                    'w-full text-left px-3 py-2 text-sm transition-colors',
                    db === currentDatabase
                      ? 'bg-blue-600/20 text-blue-300'
                      : 'text-gray-300 hover:bg-gray-700'
                  )}
                >
                  {db}
                </button>
              ))
            )}
            <div className="px-3 py-1.5 text-xs text-gray-600 border-t border-gray-700">
              Run: dolt sql-server
            </div>
          </div>
        )}
      </div>

      {/* Health indicator */}
      <div className="flex items-center gap-1.5 ml-auto">
        {healthStatus === 'ok' ? (
          <CheckCircle size={13} className="text-green-400" />
        ) : healthStatus === 'degraded' ? (
          <AlertTriangle size={13} className="text-yellow-400" />
        ) : (
          <div className="w-3 h-3 rounded-full bg-gray-600 animate-pulse" />
        )}
        <span className="text-xs text-gray-500">
          {healthStatus === 'ok' ? 'Connected' : healthStatus === 'degraded' ? 'No DB' : '...'}
        </span>
      </div>

      {/* Refresh */}
      <button
        onClick={loadData}
        className="text-gray-500 hover:text-gray-300 transition-colors"
        title="Refresh"
      >
        <RefreshCw size={14} />
      </button>
    </header>
  )
}
