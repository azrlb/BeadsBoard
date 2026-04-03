import { describe, it, expect } from 'vitest'
import {
  PRIORITY_LABELS,
  PRIORITY_COLORS,
  PRIORITY_BORDER_COLORS,
  STATUS_ORDER,
  STATUS_COLORS,
} from '../types/index.js'

describe('types/constants', () => {
  describe('PRIORITY_LABELS', () => {
    it('defines all priorities 0-3', () => {
      expect(PRIORITY_LABELS[0]).toBe('P0')
      expect(PRIORITY_LABELS[1]).toBe('P1')
      expect(PRIORITY_LABELS[2]).toBe('P2')
      expect(PRIORITY_LABELS[3]).toBe('P3')
    })
  })

  describe('PRIORITY_COLORS', () => {
    it('P0 is red (critical)', () => {
      expect(PRIORITY_COLORS[0]).toContain('red')
    })
    it('P1 is orange (high)', () => {
      expect(PRIORITY_COLORS[1]).toContain('orange')
    })
    it('P2 is yellow (medium)', () => {
      expect(PRIORITY_COLORS[2]).toContain('yellow')
    })
    it('P3 is gray (low)', () => {
      expect(PRIORITY_COLORS[3]).toContain('gray')
    })
  })

  describe('PRIORITY_BORDER_COLORS', () => {
    it('all priorities have border classes', () => {
      for (const p of [0, 1, 2, 3] as const) {
        expect(PRIORITY_BORDER_COLORS[p]).toContain('border-l-')
      }
    })
  })

  describe('STATUS_ORDER', () => {
    it('open comes before in-progress', () => {
      expect(STATUS_ORDER['open']).toBeLessThan(STATUS_ORDER['in-progress']!)
    })
    it('in-progress comes before done', () => {
      expect(STATUS_ORDER['in-progress']).toBeLessThan(STATUS_ORDER['done']!)
    })
    it('done and closed share the same column order (both map to Done column)', () => {
      expect(STATUS_ORDER['done']).toBe(STATUS_ORDER['closed'])
    })
    it('done comes before deferred', () => {
      expect(STATUS_ORDER['done']).toBeLessThan(STATUS_ORDER['deferred']!)
    })
  })

  describe('STATUS_COLORS', () => {
    it('provides color classes for active statuses', () => {
      // 'review' is no longer a canonical column — removed in kanban UX update
      const statuses = ['open', 'in-progress', 'done', 'closed']
      for (const status of statuses) {
        expect(STATUS_COLORS[status]).toBeDefined()
        expect(STATUS_COLORS[status]).toContain('bg-')
      }
    })
  })
})
