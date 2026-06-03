import { describe, it, expect } from 'vitest'
import { MALL_LOCATIONS, HOME_DEPOT_LOCATIONS, NOMINA_ROLES, HOURS_THRESHOLD } from '@/lib/constants'

describe('constants', () => {
  it('has 14 mall locations total', () => expect(MALL_LOCATIONS).toHaveLength(14))
  it('has 10 Home Depot locations', () => expect(HOME_DEPOT_LOCATIONS).toHaveLength(10))
  it('has 3 nomina roles', () => expect(NOMINA_ROLES).toHaveLength(3))
  it('hours threshold is 24.5', () => expect(HOURS_THRESHOLD).toBe(24.5))

  it('Home Depot locations are a subset of mall locations', () => {
    for (const loc of HOME_DEPOT_LOCATIONS) {
      expect(MALL_LOCATIONS).toContain(loc)
    }
  })

  it('mall includes locations not in Home Depot (Aguadilla Mall, etc)', () => {
    expect(MALL_LOCATIONS).toContain('Aguadilla Mall')
    expect(MALL_LOCATIONS).toContain('Plaza del Caribe')
    expect(MALL_LOCATIONS).toContain('Plaza las Américas')
    expect(MALL_LOCATIONS).toContain('Santa Rosa')
  })

  it('Home Depot does NOT include non-HD locations', () => {
    expect(HOME_DEPOT_LOCATIONS).not.toContain('Aguadilla Mall')
    expect(HOME_DEPOT_LOCATIONS).not.toContain('Plaza del Caribe')
    expect(HOME_DEPOT_LOCATIONS).not.toContain('Plaza las Américas')
    expect(HOME_DEPOT_LOCATIONS).not.toContain('Santa Rosa')
  })

  it('nomina roles are exactly the expected three', () => {
    expect(NOMINA_ROLES).toContain('Empleado - Consultor')
    expect(NOMINA_ROLES).toContain('Empleado - Lider')
    expect(NOMINA_ROLES).toContain('Empleado - Gerente')
  })

  it('HOURS_THRESHOLD is a number', () => {
    expect(typeof HOURS_THRESHOLD).toBe('number')
  })
})
