import { createContext, useContext, type Dispatch, type PropsWithChildren } from "react"
import { useImmerReducer } from "use-immer"

export const defaultTotalQuestions = 5

export type FlashMessage = { id: number; text: string }

type GlobalState = {
  /** null means "all categories" */
  selectedCategoryId: number | null
  selectedTotalQs: number
  gameOver: boolean
  flashMessages: FlashMessage[]
}

export type GlobalAction =
  | { type: "gameReset" }
  | { type: "setSelectedCategory"; value: number | null }
  | { type: "setSelectedTotalQs"; value: number }
  | { type: "gameOver"; value: boolean }
  | { type: "flashMessage"; value: string | string[] }
  | { type: "clearFlashMessages" }
  | { type: "removeFlashMessage"; id: number }

const initialState: GlobalState = {
  selectedCategoryId: null,
  selectedTotalQs: defaultTotalQuestions,
  gameOver: true,
  flashMessages: []
}

let nextFlashId = 1

function reducer(draft: GlobalState, action: GlobalAction): void {
  switch (action.type) {
    case "gameReset":
      draft.gameOver = true
      draft.selectedTotalQs = defaultTotalQuestions
      draft.selectedCategoryId = null
      return
    case "setSelectedCategory":
      draft.selectedCategoryId = action.value
      return
    case "setSelectedTotalQs":
      draft.selectedTotalQs = action.value
      return
    case "gameOver":
      draft.gameOver = action.value
      return
    case "flashMessage": {
      const texts = Array.isArray(action.value) ? action.value : [action.value]
      texts.forEach(text => draft.flashMessages.push({ id: nextFlashId++, text }))
      return
    }
    case "clearFlashMessages":
      draft.flashMessages = []
      return
    case "removeFlashMessage":
      draft.flashMessages = draft.flashMessages.filter(m => m.id !== action.id)
      return
  }
}

export const GlobalStateContext = createContext<GlobalState>(initialState)
export const GlobalDispatchContext = createContext<Dispatch<GlobalAction>>(() => {})

export function GlobalContextProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useImmerReducer(reducer, initialState)
  return (
    <GlobalStateContext.Provider value={state}>
      <GlobalDispatchContext.Provider value={dispatch}>{children}</GlobalDispatchContext.Provider>
    </GlobalStateContext.Provider>
  )
}

export const useAppState = () => useContext(GlobalStateContext)
export const useAppDispatch = () => useContext(GlobalDispatchContext)

/** Convenience: dispatch one or more flash messages. */
export function useFlash() {
  const dispatch = useAppDispatch()
  return (value: string | string[]) => dispatch({ type: "flashMessage", value })
}
