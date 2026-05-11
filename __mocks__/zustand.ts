import { afterEach, vi } from 'vitest'
import { act } from '@testing-library/react'
import type { StateCreator, StoreApi } from 'zustand'

const actualZustand = await vi.importActual<typeof import('zustand')>('zustand')

// Re-export everything from the real zustand, then override `create`
export * from 'zustand'

// Track all stores so we can reset them between tests
const storeResetFns = new Set<() => void>()

// Zustand v5 create() — supports both `create(fn)` and `create()(fn)` patterns
const actualCreate = actualZustand.create

type CreateFn = typeof actualCreate

/**
 * Drop-in replacement for zustand's `create` that captures the initial state
 * and resets every store after each test.
 *
 * Supports:
 *   - create<T>()(stateCreator)  — curried (used with TypeScript generics)
 *   - create(stateCreator)       — direct
 *   - create()(stateCreator)     — middleware pattern (persist, etc.)
 */
export const create = (<T,>(stateCreator?: StateCreator<T, [], []>) => {
  // Curried usage: create<T>() returns an init function
  if (stateCreator === undefined) {
    return (sc: StateCreator<T, [], []>) => createStore(sc)
  }
  // Direct usage: create(fn)
  return createStore(stateCreator)
}) as CreateFn

function createStore<T>(stateCreator: StateCreator<T, [], []>) {
  const store = actualCreate(stateCreator) as StoreApi<T> & (() => T)
  const initialState = store.getState()

  storeResetFns.add(() => {
    store.setState(initialState, true)
  })

  return store
}

// Reset all stores after each test
afterEach(() => {
  act(() => {
    storeResetFns.forEach((reset) => reset())
  })
})
