import { describe, expect, it } from 'vitest'
import { siteTitle } from './site.ts'

// Placeholder so the test job has something to run until the store tests land (Phase 3).
describe('site', () => {
  it('has a title', () => {
    expect(siteTitle).toBe('Hogweed Paths')
  })
})
