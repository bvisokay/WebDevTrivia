import { useState } from "react"
import { api, errorMessages } from "../../api/client"
import { normalizeCategoryName, validateCategoryName } from "../../lib/util"
import { useFlash } from "../../store/GlobalContext"
import type { Category } from "../../lib/types"
import { BtnSmall } from "../../styles/GlobalComponents/Button"
import { FormControl, Modal } from "../../styles/GlobalComponents"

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
    <Modal role="dialog" aria-modal="true">
      <form
        onSubmit={e => {
          e.preventDefault()
          void confirmEditHandler()
        }}
      >
        <FormControl>
          <label htmlFor="edit-category-name">Edit Category Name</label>
          <input autoFocus id="edit-category-name" type="text" value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} />
        </FormControl>
        <BtnSmall type="button" onClick={closeModalHandler}>
          Cancel
        </BtnSmall>
        <BtnSmall type="submit" disabled={saving}>
          Confirm
        </BtnSmall>
      </form>
    </Modal>
  )
}

export default EditCategoryModal
