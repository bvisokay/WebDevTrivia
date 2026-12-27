import { useEffect } from "react"
import { useNavigate } from "react-router"
import { useImmerReducer } from "use-immer"
import { api, errorMessages } from "../../api/client"
import { validateCategoryName } from "../../lib/util"
import { useFlash } from "../../store/GlobalContext"

//styles
import { inputClass } from "../../lib/ui"
import Button from "../ui/Button"
import Card from "../ui/Card"
import Field from "../ui/Field"

type NewCategoryActionTypes = { type: "clearField" } | { type: "nameChange"; value: string } | { type: "submitRequest" } | { type: "saveRequestStarted" } | { type: "saveRequestFinished" }

type OriginalStateTypes = {
  name: {
    value: string
    hasErrors: boolean
    message: string
  }
  isSaving: boolean
  sendCount: number
}

const originalState = {
  name: {
    value: "",
    hasErrors: false,
    message: ""
  },
  isSaving: false, // to gray out button while processing
  sendCount: 0
}

function ourReducer(draft: OriginalStateTypes, action: NewCategoryActionTypes) {
  switch (action.type) {
    case "clearField":
      draft.name.value = ""
      return
    case "nameChange":
      draft.name.hasErrors = false
      draft.name.value = action.value
      return
    case "submitRequest":
      {
        const error = validateCategoryName(draft.name.value)
        if (error) {
          draft.name.hasErrors = true
          draft.name.message = error
        }
      }
      if (!draft.name.hasErrors) {
        draft.sendCount++
      }
      return
    case "saveRequestStarted":
      draft.isSaving = true
      return
    case "saveRequestFinished":
      draft.isSaving = false
      return
  }
}

const NewCategoryForm = () => {
  const flash = useFlash()
  const navigate = useNavigate()

  const [state, dispatch] = useImmerReducer(ourReducer, originalState)

  useEffect(() => {
    if (!state.sendCount) return
    let cancelled = false
    dispatch({ type: "saveRequestStarted" })
    api
      .createCategory(state.name.value)
      .then(cat => {
        if (cancelled) return
        flash(`Category '${cat.name}' added`)
        void navigate(-1)
      })
      .catch((err: unknown) => !cancelled && flash(errorMessages(err, "Category could not be added")))
      .finally(() => !cancelled && dispatch({ type: "saveRequestFinished" }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.sendCount])

  function newCategoryHandler(e: React.FormEvent) {
    e.preventDefault()
    dispatch({ type: "nameChange", value: state.name.value })
    dispatch({ type: "submitRequest" })
  }

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={newCategoryHandler} className="space-y-5">
        <Field id="category-name" label="Category Name" error={state.name.hasErrors && state.name.message}>
          {props => (
            <input
              {...props}
              autoFocus
              type="text"
              className={inputClass}
              value={state.name.value}
              onChange={e => dispatch({ type: "nameChange", value: e.target.value })}
            />
          )}
        </Field>
        <Button type="submit" disabled={state.isSaving}>
          {state.isSaving ? "Saving..." : "Add Category"}
        </Button>
      </form>
    </Card>
  )
}

export default NewCategoryForm
