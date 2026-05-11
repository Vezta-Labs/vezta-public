import { Provider, createStore } from 'jotai'
import { useHydrateAtoms } from 'jotai/react/utils'
import type { ReactNode } from 'react'
import type { WritableAtom } from 'jotai'

type AnyWritableAtom = WritableAtom<unknown, unknown[], unknown>
type InitialValues = Array<[AnyWritableAtom, unknown]>

/**
 * Helper component that hydrates atom initial values into the Jotai store.
 */
function HydrateAtoms({
  initialValues,
  children,
}: {
  initialValues: InitialValues
  children: ReactNode
}) {
  useHydrateAtoms(initialValues)
  return <>{children}</>
}

/**
 * Test wrapper that provides a fresh Jotai store with optional initial atom values.
 *
 * Usage:
 *   render(<MyComponent />, {
 *     wrapper: ({ children }) => (
 *       <TestProvider initialValues={[[wsStatusAtom, 'connected']]}>
 *         {children}
 *       </TestProvider>
 *     ),
 *   })
 */
export function TestProvider({
  initialValues = [],
  children,
}: {
  initialValues?: InitialValues
  children: ReactNode
}) {
  const store = createStore()

  return (
    <Provider store={store}>
      <HydrateAtoms initialValues={initialValues}>
        {children}
      </HydrateAtoms>
    </Provider>
  )
}
