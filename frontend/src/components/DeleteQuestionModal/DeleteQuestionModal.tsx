import { useState } from "react"
import { api, errorMessages } from "../../api/client"
import { useFlash } from "../../store/GlobalContext"
import type { Question } from "../../lib/types"
import { BtnSmall } from "../../styles/GlobalComponents/Button"
import { Modal } from "../../styles/GlobalComponents"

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
    <Modal role="alertdialog" aria-modal="true">
      <p>Are you sure you want to delete this question?</p>
      <p>
        <em>{tgtQuestion.question}</em>
      </p>
      <BtnSmall autoFocus onClick={closeModalHandler}>
        Cancel
      </BtnSmall>
      <BtnSmall onClick={() => void deleteHandler()} disabled={busy}>
        Confirm
      </BtnSmall>
    </Modal>
  )
}

export default DeleteQuestionModal
