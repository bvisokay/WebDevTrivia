import { useState } from "react"
import { api, errorMessages } from "../../api/client"
import { LIMITS, validateAnswers } from "../../lib/util"
import { useFlash } from "../../store/GlobalContext"
import type { Category, Question } from "../../lib/types"
import { BtnSmall } from "../../styles/GlobalComponents/Button"
import { FormControl, SectionTitle, Modal } from "../../styles/GlobalComponents"

interface EditQuestionModalProps {
  tgtQuestion: Question
  categories: Category[]
  closeModalHandler: () => void
  onSaved: () => void
}

const EditQuestionModal = ({ tgtQuestion, categories, closeModalHandler, onSaved }: EditQuestionModalProps) => {
  const flash = useFlash()
  const [categoryId, setCategoryId] = useState(tgtQuestion.category_id)
  const [question, setQuestion] = useState(tgtQuestion.question)
  const [correct, setCorrect] = useState(tgtQuestion.correct_answer)
  const [incorrect, setIncorrect] = useState<[string, string, string]>([...tgtQuestion.incorrect_answers] as [string, string, string])
  const [saving, setSaving] = useState(false)

  const changed =
    categoryId !== tgtQuestion.category_id ||
    question !== tgtQuestion.question ||
    correct !== tgtQuestion.correct_answer ||
    incorrect.some((a, i) => a !== tgtQuestion.incorrect_answers[i])

  const setIncorrectAt = (i: number, value: string) =>
    setIncorrect(prev => prev.map((a, j) => (j === i ? value : a)) as [string, string, string])

  const editHandler = async () => {
    if (!changed) {
      closeModalHandler()
      return
    }
    const problems = validateAnswers(correct, incorrect)
    if (!question.trim()) problems.unshift("Question cannot be empty")
    if (question.trim().length > LIMITS.question) problems.unshift(`Question cannot exceed ${LIMITS.question} characters`)
    if (problems.length) {
      flash(problems)
      return
    }
    setSaving(true)
    try {
      await api.updateQuestion(tgtQuestion.id, {
        category_id: categoryId,
        question: question.trim(),
        correct_answer: correct.trim(),
        incorrect_answers: incorrect.map(a => a.trim()) as [string, string, string]
      })
      flash("Question updated")
      onSaved()
      closeModalHandler()
    } catch (err) {
      flash(errorMessages(err, "Question could not be updated"))
      setSaving(false)
    }
  }

  return (
    <Modal role="dialog" aria-modal="true" aria-labelledby="edit-question-title">
      <SectionTitle id="edit-question-title">Edit Question</SectionTitle>
      <div>
        <FormControl>
          <label htmlFor="edit-category">Category</label>
          <select autoFocus id="edit-category" value={categoryId} onChange={e => setCategoryId(Number(e.target.value))}>
            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </FormControl>
        <FormControl>
          <label htmlFor="edit-question">Question</label>
          <textarea id="edit-question" rows={3} value={question} onChange={e => setQuestion(e.target.value)} />
        </FormControl>
        <FormControl>
          <label htmlFor="edit-correct">Correct Answer</label>
          <input id="edit-correct" type="text" value={correct} onChange={e => setCorrect(e.target.value)} />
        </FormControl>
        {incorrect.map((answer, i) => (
          <FormControl key={i}>
            <label htmlFor={`edit-incorrect-${i}`}>Incorrect Answer {i + 1}</label>
            <input id={`edit-incorrect-${i}`} type="text" value={answer} onChange={e => setIncorrectAt(i, e.target.value)} />
          </FormControl>
        ))}
      </div>
      <div>
        <BtnSmall onClick={closeModalHandler}>Cancel</BtnSmall>
        <BtnSmall onClick={() => void editHandler()} disabled={saving}>
          {saving ? "Saving..." : "Confirm"}
        </BtnSmall>
      </div>
    </Modal>
  )
}

export default EditQuestionModal
