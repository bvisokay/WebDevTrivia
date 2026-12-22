import { useEffect, useState } from "react"
import { BackDrop, SettingsPanel } from "./OptionsModalStyles"
import { BtnPrimary } from "../../styles/GlobalComponents/Button"
import { SectionTitle, FormControl, SectionText } from "../../styles/GlobalComponents"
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
    <BackDrop>
      <SettingsPanel role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <SectionTitle id="settings-title">Settings</SectionTitle>
        {loadError && <SectionText>Categories could not be loaded.</SectionText>}
        {!categories && !loadError && <SectionText>Loading...</SectionText>}
        {categories && (
          <form onSubmit={saveSettingsHandler}>
            <FormControl>
              <label htmlFor="category">Category</label>
              <select
                autoFocus
                id="category"
                value={appState.selectedCategoryId ?? "all"}
                onChange={e =>
                  appDispatch({ type: "setSelectedCategory", value: e.target.value === "all" ? null : Number(e.target.value) })
                }
              >
                <option value="all">All</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name} ({category.question_count})
                  </option>
                ))}
              </select>
            </FormControl>

            <FormControl>
              <label htmlFor="numQ">Number of Questions</label>
              <select
                id="numQ"
                value={appState.selectedTotalQs}
                onChange={e => appDispatch({ type: "setSelectedTotalQs", value: Number(e.target.value) })}
              >
                {QUESTION_COUNTS.map(n => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </FormControl>

            <div className="btn-container">
              <BtnPrimary type="submit">Start</BtnPrimary>
              <BtnPrimary type="button" onClick={closeSettingsHandler}>
                Cancel
              </BtnPrimary>
            </div>
          </form>
        )}
        {loadError && (
          <BtnPrimary type="button" onClick={closeSettingsHandler}>
            Close
          </BtnPrimary>
        )}
      </SettingsPanel>
    </BackDrop>
  )
}

export default OptionsModal
