import { useState } from "react"
import { api, errorMessages } from "../../api/client"
import { normalizeCategoryName, validateCategoryName } from "../../lib/util"
import { useFlash } from "../../store/GlobalContext"
import type { Category } from "../../lib/types"
import { inputClass } from "../../lib/ui"
import Button from "../ui/Button"
import Dialog from "../ui/Dialog"
import Field from "../ui/Field"

interface EditCategoryModalProps {
  tgtCategory: Category
  closeModalHandler: () => void
  onSaved: () => void
}

const EditCategoryModal = ({ tgtCategory, closeModalHandler, onSaved }: EditCategoryModalProps) => {
  const flash = useFlash()
  const [newCategoryName, setNewCategoryName] = useState(tgtCategory.name)
  const [saving, setSaving] = useState(false)

  const confirmEditHandler = async () => {
    const error = validateCategoryName(newCategoryName)
    if (error) {
      flash(error)
      return
    }
    if (normalizeCategoryName(newCategoryName) === tgtCategory.name) {
      closeModalHandler()
      return
    }
    setSaving(true)
    try {
      const updated = await api.renameCategory(tgtCategory.id, newCategoryName)
      flash(`Category renamed to '${updated.name}'`)
      onSaved()
      closeModalHandler()
    } catch (err) {
      flash(errorMessages(err, "Category could not be renamed"))
      setSaving(false)
    }
  }

  return (
    <Dialog title="Rename Category" onClose={closeModalHandler}>
      <form
        onSubmit={e => {
          e.preventDefault()
          void confirmEditHandler()
        }}
      >
        <Field id="edit-category-name" label="Category Name">
          {props => (
            <input {...props} autoFocus type="text" className={inputClass} value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} />
          )}
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={closeModalHandler}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

export default EditCategoryModal
