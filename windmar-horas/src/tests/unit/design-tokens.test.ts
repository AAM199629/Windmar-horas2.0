import { describe, it, expect } from 'vitest'
import {
  CANAL_COLORS,
  PIPELINE_COLORS,
  ROLE_COLORS,
  STATUS_COLORS,
  COMUNICADO_COLORS,
  CHART_COLORS,
} from '@/lib/design-tokens'

describe('design tokens', () => {
  describe('CANAL_COLORS', () => {
    it('has tokens for cambaceo', () => {
      expect(CANAL_COLORS).toHaveProperty('cambaceo')
    })

    it('has tokens for mall', () => {
      expect(CANAL_COLORS).toHaveProperty('mall')
    })

    it('has tokens for independiente', () => {
      expect(CANAL_COLORS).toHaveProperty('independiente')
    })

    it('has tokens for excluded', () => {
      expect(CANAL_COLORS).toHaveProperty('excluded')
    })

    it('each canal color has bg, text, light, border properties', () => {
      for (const canal of ['cambaceo', 'mall', 'independiente', 'excluded'] as const) {
        expect(CANAL_COLORS[canal]).toHaveProperty('bg')
        expect(CANAL_COLORS[canal]).toHaveProperty('text')
        expect(CANAL_COLORS[canal]).toHaveProperty('light')
        expect(CANAL_COLORS[canal]).toHaveProperty('border')
      }
    })
  })

  describe('PIPELINE_COLORS', () => {
    it('has tokens for all 5 pipelines', () => {
      expect(PIPELINE_COLORS).toHaveProperty('Residential Solar')
      expect(PIPELINE_COLORS).toHaveProperty('Commercial Solar')
      expect(PIPELINE_COLORS).toHaveProperty('Roofing')
      expect(PIPELINE_COLORS).toHaveProperty('PPS')
      expect(PIPELINE_COLORS).toHaveProperty('Water Products')
    })

    it('each pipeline color has hex, tailwind, bg, text properties', () => {
      for (const key of ['Residential Solar', 'Commercial Solar', 'Roofing', 'PPS', 'Water Products']) {
        const token = PIPELINE_COLORS[key]
        expect(token).toHaveProperty('hex')
        expect(token).toHaveProperty('tailwind')
        expect(token).toHaveProperty('bg')
        expect(token).toHaveProperty('text')
      }
    })

    it('hex values start with #', () => {
      for (const key of Object.keys(PIPELINE_COLORS)) {
        expect(PIPELINE_COLORS[key].hex).toMatch(/^#[0-9a-f]{6}$/i)
      }
    })
  })

  describe('ROLE_COLORS', () => {
    it('has tokens for all nomina roles', () => {
      expect(ROLE_COLORS).toHaveProperty('Empleado - Consultor')
      expect(ROLE_COLORS).toHaveProperty('Empleado - Lider')
      expect(ROLE_COLORS).toHaveProperty('Empleado - Gerente')
    })

    it('has tokens for Promotor and Full Commission', () => {
      expect(ROLE_COLORS).toHaveProperty('Promotor')
      expect(ROLE_COLORS).toHaveProperty('Full Commission')
    })

    it('role color values are non-empty strings', () => {
      for (const key of Object.keys(ROLE_COLORS)) {
        expect(typeof ROLE_COLORS[key]).toBe('string')
        expect(ROLE_COLORS[key].length).toBeGreaterThan(0)
      }
    })
  })

  describe('STATUS_COLORS', () => {
    it('has tokens for Completed, Missed, Upcoming', () => {
      expect(STATUS_COLORS).toHaveProperty('Completed')
      expect(STATUS_COLORS).toHaveProperty('Missed')
      expect(STATUS_COLORS).toHaveProperty('Upcoming')
    })

    it('each status color has bg, text, dot properties', () => {
      for (const status of ['Completed', 'Missed', 'Upcoming'] as const) {
        expect(STATUS_COLORS[status]).toHaveProperty('bg')
        expect(STATUS_COLORS[status]).toHaveProperty('text')
        expect(STATUS_COLORS[status]).toHaveProperty('dot')
      }
    })
  })

  describe('COMUNICADO_COLORS', () => {
    it('has tokens for none, comunicado1, comunicado2, terminacion', () => {
      expect(COMUNICADO_COLORS).toHaveProperty('none')
      expect(COMUNICADO_COLORS).toHaveProperty('comunicado1')
      expect(COMUNICADO_COLORS).toHaveProperty('comunicado2')
      expect(COMUNICADO_COLORS).toHaveProperty('terminacion')
    })

    it('each comunicado color has label property', () => {
      for (const key of ['none', 'comunicado1', 'comunicado2', 'terminacion'] as const) {
        expect(COMUNICADO_COLORS[key]).toHaveProperty('label')
        expect(typeof COMUNICADO_COLORS[key].label).toBe('string')
      }
    })
  })

  describe('CHART_COLORS', () => {
    it('has at least 10 chart colors', () => {
      expect(CHART_COLORS.length).toBeGreaterThanOrEqual(10)
    })

    it('all chart colors are valid hex strings', () => {
      for (const color of CHART_COLORS) {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i)
      }
    })
  })
})
