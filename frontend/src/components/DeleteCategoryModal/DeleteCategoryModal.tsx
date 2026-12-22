import { useState } from "react"
import styled from "styled-components"
import { IoWarning } from "react-icons/io5"
import { api, errorMessages } from "../../api/client"
import { useFlash } from "../../store/GlobalContext"
import type { Category } from "../../lib/types"
import { BtnSmall } from "../../styles/GlobalComponents/Button"
import { Modal } from "../../styles/GlobalComponents"

const ModalTitle = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 0.5rem;
  svg {
    font-size: 1.25rem;
    color: orangered;
    margin-right: 0.5rem;
  }
`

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
    <Modal role="alertdialog" aria-modal="true">
      <ModalTitle>
        <IoWarning />
        <strong>Delete Category?</strong>
      </ModalTitle>
      <p>
        Delete &apos;{tgtCategory.name}&apos;
        {count === 0 ? "" : count === 1 ? " and the one question in it" : ` and all ${count} questions in it`}?
      </p>
      <p>This action cannot be undone.</p>
      <BtnSmall autoFocus onClick={closeModalHandler}>
        Cancel
      </BtnSmall>
      <BtnSmall onClick={() => void confirmDeleteHandler()} disabled={busy}>
        Confirm
      </BtnSmall>
    </Modal>
  )
}

export default DeleteCategoryModal
