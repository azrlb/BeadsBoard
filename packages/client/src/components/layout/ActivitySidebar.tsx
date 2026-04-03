import { useEffect, useState } from 'react'
import { Activity } from 'lucide-react'
import { fetchRecentActivity } from '../../services/api.js'
import type { ActivityEvent } from '../../types/index.js'

export function ActivitySidebar() {
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const data = await fetchRecentActivity(50)
        setEvents(data)
      } catch {
        setEvents([])
      } finally {
        setLoading(false)
      }
    }
    void load()
    const interval = setInterval(load, 30_000)
    return () => clearInterval(interval)
  }, [])

  return (
    <aside className="w-64 min-w-64 border-l border-gray-700 bg-gray-900 flex flex-col overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-700">
        <Activity size={13} className="text-gray-500" />
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Activity</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-3 text-xs text-gray-600">Loading...</div>
        ) : events.length === 0 ? (
          <div className="p-3 text-xs text-gray-600 italic">No recent activity.</div>
        ) : (
          <div className="flex flex-col divide-y divide-gray-800">
            {events.map((event) => (
              <div key={event.id} className="px-3 py-2">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="text-xs font-mono text-gray-500 truncate">{event.issue_id}</span>
                  <span className="text-xs text-gray-700 whitespace-nowrap">
                    {timeAgo(event.created_at)}
                  </span>
                </div>
                <p className="text-xs text-gray-400 leading-snug">
                  {formatEvent(event)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}

function formatEvent(event: ActivityEvent): string {
  if (event.field && event.old_value && event.new_value) {
    return `${event.field}: ${event.old_value} → ${event.new_value}`
  }
  return event.event_type
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}
