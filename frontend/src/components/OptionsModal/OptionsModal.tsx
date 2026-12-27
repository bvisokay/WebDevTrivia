import { useEffect, useState } from "react"
import Button from "../ui/Button"
import Dialog from "../ui/Dialog"
import Field from "../ui/Field"
import { inputClass } from "../../lib/ui"
import { useAppDispatch, useAppState } from "../../store/GlobalContext"
import { api } from "../../api/client"
import type { Category } from "../../lib/types"

export type OptionsModalProps = {
  saveSettingsHandler: (e: React.FormEvent) => void
  closeSettingsHandler: () => void
}

const QUESTION_COUNTS = [5, 10, 25]

const OptionsModal = ({ saveSettingsHandler, closeSettingsHandler }: OptionsModalProps) => {
  const appDispatch = useAppDispatch()
  const appState = useAppState()
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .categories()
      .then(cats => !cancelled && setCategories(cats.filter(c => c.question_count > 0)))
      .catch(() => !cancelled && setLoadError(true))
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Dialog title="Settings" onClose={closeSettingsHandler}>
      {loadError && <p>Categories could not be loaded.</p>}
      {!categories && !loadError && <p className="text-muted-foreground">Loading...</p>}
      {categories && (
        <form onSubmit={saveSettingsHandler} className="space-y-5">
          <Field id="category" label="Category">
            {props => (
              <select
                {...props}
                autoFocus
                className={inputClass}
                value={appState.selectedCategoryId ?? "all"}
                onChange={e => appDispatch({ type: "setSelectedCategory", value: e.target.value === "all" ? null : Number(e.target.value) })}
              >
                <option value="all">All</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name} ({category.question_count})
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field id="numQ" label="Number of Questions">
            {props => (
              <select
                {...props}
                className={inputClass}
                value={appState.selectedTotalQs}
                onChange={e => appDispatch({ type: "setSelectedTotalQs", value: Number(e.target.value) })}
              >
                {QUESTION_COUNTS.map(n => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={closeSettingsHandler}>
              Cancel
            </Button>
            <Button type="submit">Start</Button>
          </div>
        </form>
      )}
      {loadError && (
        <div className="mt-6 flex justify-end">
          <Button variant="outline" onClick={closeSettingsHandler}>
            Cancel
          </Button>
        </div>
      )}
    </Dialog>
  )
}

export default OptionsModal
