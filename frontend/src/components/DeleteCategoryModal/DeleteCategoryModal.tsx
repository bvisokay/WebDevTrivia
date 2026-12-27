import { useState } from "react"
import { api, errorMessages } from "../../api/client"
import { useFlash } from "../../store/GlobalContext"
import type { Category } from "../../lib/types"
import Button from "../ui/Button"
import Dialog from "../ui/Dialog"

interface DeleteCategoryModalProps {
  tgtCategory: Category
  closeModalHandler: () => void
  onSaved: () => void
}

const DeleteCategoryModal = ({ tgtCategory, closeModalHandler, onSaved }: DeleteCategoryModalProps) => {
  const flash = useFlash()
  const [busy, setBusy] = useState(false)
  const count = tgtCategory.question_count

  const confirmDeleteHandler = async () => {
    setBusy(true)
    try {
      await api.deleteCategory(tgtCategory.id)
      flash(`Category '${tgtCategory.name}' deleted`)
      onSaved()
      closeModalHandler()
    } catch (err) {
      flash(errorMessages(err, "Category could not be deleted"))
      setBusy(false)
    }
  }

  return (
    <Dialog role="alertdialog" title="Delete Category?" onClose={closeModalHandler}>
      <p>
        Delete &apos;{tgtCategory.name}&apos;
        {count === 0 ? "" : count === 1 ? " and the one question in it" : ` and all ${count} questions in it`}?
      </p>
      <p className="mt-2 text-muted-foreground">This action cannot be undone.</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" autoFocus onClick={closeModalHandler}>
          Cancel
        </Button>
        <Button variant="danger" onClick={() => void confirmDeleteHandler()} disabled={busy}>
          {busy ? "Deleting..." : "Delete"}
        </Button>
      </div>
    </Dialog>
  )
}

export default DeleteCategoryModal
