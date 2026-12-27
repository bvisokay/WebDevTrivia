import { useState } from "react"
import { api, errorMessages } from "../../api/client"
import { LIMITS, validateAnswers } from "../../lib/util"
import { useFlash } from "../../store/GlobalContext"
import type { Category, Question } from "../../lib/types"
import { inputClass, textareaClass } from "../../lib/ui"
import Button from "../ui/Button"
import Dialog from "../ui/Dialog"
import Field from "../ui/Field"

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
    <Dialog title="Edit Question" onClose={closeModalHandler}>
      <div className="space-y-4">
        <Field id="edit-category" label="Category">
          {props => (
            <select {...props} autoFocus className={inputClass} value={categoryId} onChange={e => setCategoryId(Number(e.target.value))}>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id="edit-question" label="Question">
          {props => <textarea {...props} rows={3} className={textareaClass} value={question} onChange={e => setQuestion(e.target.value)} />}
        </Field>
        <Field id="edit-correct" label="Correct Answer">
          {props => <input {...props} type="text" className={inputClass} value={correct} onChange={e => setCorrect(e.target.value)} />}
        </Field>
        {incorrect.map((answer, i) => (
          <Field key={i} id={`edit-incorrect-${i}`} label={`Incorrect Answer ${i + 1}`}>
            {props => <input {...props} type="text" className={inputClass} value={answer} onChange={e => setIncorrectAt(i, e.target.value)} />}
          </Field>
        ))}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={closeModalHandler}>
          Cancel
        </Button>
        <Button onClick={() => void editHandler()} disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>
    </Dialog>
  )
}

export default EditQuestionModal
