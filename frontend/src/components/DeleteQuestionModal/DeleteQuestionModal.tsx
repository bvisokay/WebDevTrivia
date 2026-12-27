import { useState } from "react"
import { api, errorMessages } from "../../api/client"
import { useFlash } from "../../store/GlobalContext"
import type { Question } from "../../lib/types"
import Button from "../ui/Button"
import Dialog from "../ui/Dialog"

interface DeleteQuestionModalProps {
  tgtQuestion: Question
  closeModalHandler: () => void
  onSaved: () => void
}

const DeleteQuestionModal = ({ tgtQuestion, closeModalHandler, onSaved }: DeleteQuestionModalProps) => {
  const flash = useFlash()
  const [busy, setBusy] = useState(false)

  const deleteHandler = async () => {
    setBusy(true)
    try {
      await api.deleteQuestion(tgtQuestion.id)
      flash("Question deleted")
      onSaved()
      closeModalHandler()
    } catch (err) {
      flash(errorMessages(err, "Question could not be deleted"))
      setBusy(false)
    }
  }

  return (
    <Dialog role="alertdialog" title="Delete Question?" onClose={closeModalHandler}>
      <p className="break-words">{tgtQuestion.question}</p>
      <p className="mt-2 text-muted-foreground">This action cannot be undone.</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" autoFocus onClick={closeModalHandler}>
          Cancel
        </Button>
        <Button variant="danger" onClick={() => void deleteHandler()} disabled={busy}>
          {busy ? "Deleting..." : "Delete"}
        </Button>
      </div>
    </Dialog>
  )
}

export default DeleteQuestionModal
