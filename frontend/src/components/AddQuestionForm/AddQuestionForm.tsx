import { useEffect, useRef } from "react"
import { Link, useNavigate } from "react-router"
import { useImmerReducer } from "use-immer"
import { api, errorMessages } from "../../api/client"
import { LIMITS, validateAnswers } from "../../lib/util"
import { useFlash } from "../../store/GlobalContext"

// types
import type { Category } from "../../lib/types"

// styles
import { SectionTitle, FormControl, SectionNarrow, LiveValidateMessage } from "../../styles/GlobalComponents"
import { BtnPrimary, BtnSmall } from "../../styles/GlobalComponents/Button"

// Parent component is pages/AddQuestion, which loads the categories.

type AddQuestionActionTypes = { type: "categoryImmediately"; value: string } | { type: "questionImmediately"; value: string } | { type: "correctAnswerImmediately"; value: string } | { type: "incorrectAnswer1Immediately"; value: string } | { type: "incorrectAnswer2Immediately"; value: string } | { type: "incorrectAnswer3Immediately"; value: string } | { type: "submitForm" } | { type: "saveRequestStarted" } | { type: "saveRequestFinished" } | { type: "clearFields" }

interface InitialStateType {
  category: {
    value: string
    hasErrors: boolean
    message: string
  }
  question: {
    value: string
    hasErrors: boolean
    message: string
  }
  correctAnswer: {
    value: string
    hasErrors: boolean
    message: string
  }
  incorrectAnswer1: {
    value: string
    hasErrors: boolean
    message: string
  }
  incorrectAnswer2: {
    value: string
    hasErrors: boolean
    message: string
  }
  incorrectAnswer3: {
    value: string
    hasErrors: boolean
    message: string
  }
  submitCount: number
  isSaving: boolean
}

// Initial State for Reducer
const initialState = {
  category: {
    value: "",
    hasErrors: false,
    message: ""
  },
  question: {
    value: "",
    hasErrors: false,
    message: ""
  },
  correctAnswer: {
    value: "",
    hasErrors: false,
    message: ""
  },
  incorrectAnswer1: {
    value: "",
    hasErrors: false,
    message: ""
  },
  incorrectAnswer2: {
    value: "",
    hasErrors: false,
    message: ""
  },
  incorrectAnswer3: {
    value: "",
    hasErrors: false,
    message: ""
  },
  submitCount: 0,
  isSaving: false
}

// Reducer Function (Switch)
function ourReducer(draft: InitialStateType, action: AddQuestionActionTypes) {
  switch (action.type) {
    case "categoryImmediately":
      /* alert(action.value) */
      draft.category.hasErrors = false
      draft.category.value = action.value
      if (draft.category.value == "") {
        //alert("hello form the category case")
        draft.category.hasErrors = true
        draft.category.message = "Please select a category"
      }
      return
    case "questionImmediately":
      draft.question.hasErrors = false
      draft.question.value = action.value
      if (draft.question.value.length > LIMITS.question) {
        draft.question.hasErrors = true
        draft.question.message = `Field cannot exceed ${LIMITS.question} characters.`
      }
      return
    case "correctAnswerImmediately":
      draft.correctAnswer.hasErrors = false
      draft.correctAnswer.value = action.value
      if (draft.correctAnswer.value.length > LIMITS.answer) {
        draft.correctAnswer.hasErrors = true
        draft.correctAnswer.message = `Field cannot exceed ${LIMITS.answer} characters.`
      }
      return
    case "incorrectAnswer1Immediately":
      /* alert(action.value) */
      draft.incorrectAnswer1.hasErrors = false
      draft.incorrectAnswer1.value = action.value
      if (draft.incorrectAnswer1.value.length > LIMITS.answer) {
        draft.incorrectAnswer1.hasErrors = true
        draft.incorrectAnswer1.message = `Field cannot exceed ${LIMITS.answer} characters.`
      }
      return
    case "incorrectAnswer2Immediately":
      draft.incorrectAnswer2.hasErrors = false
      draft.incorrectAnswer2.value = action.value
      if (draft.incorrectAnswer2.value.length > LIMITS.answer) {
        draft.incorrectAnswer2.hasErrors = true
        draft.incorrectAnswer2.message = `Field cannot exceed ${LIMITS.answer} characters.`
      }
      return
    case "incorrectAnswer3Immediately":
      draft.incorrectAnswer3.hasErrors = false
      draft.incorrectAnswer3.value = action.value
      if (draft.incorrectAnswer3.value.length > LIMITS.answer) {
        draft.incorrectAnswer3.hasErrors = true
        draft.incorrectAnswer3.message = `Field cannot exceed ${LIMITS.answer} characters.`
      }
      return
    case "submitForm":
      if (draft.category.value.trim() == "") {
        draft.category.hasErrors = true
        draft.category.message = "You must choose a category."
      }
      if (draft.question.value.trim() == "") {
        draft.question.hasErrors = true
        draft.question.message = "This field cannot be left blank."
      }
      if (draft.correctAnswer.value.trim() == "") {
        draft.correctAnswer.hasErrors = true
        draft.correctAnswer.message = "This field cannot be left blank."
      }
      if (draft.incorrectAnswer1.value.trim() == "") {
        draft.incorrectAnswer1.hasErrors = true
        draft.incorrectAnswer1.message = "This field cannot be left blank."
      }
      if (draft.incorrectAnswer2.value.trim() == "") {
        draft.incorrectAnswer2.hasErrors = true
        draft.incorrectAnswer2.message = "This field cannot be left blank"
      }
      if (draft.incorrectAnswer3.value.trim() == "") {
        draft.incorrectAnswer3.hasErrors = true
        draft.incorrectAnswer3.message = "This field cannot be left blank."
      }
      if (!draft.correctAnswer.hasErrors && !draft.incorrectAnswer1.hasErrors && !draft.incorrectAnswer2.hasErrors && !draft.incorrectAnswer3.hasErrors) {
        const [answerError] = validateAnswers(draft.correctAnswer.value, [draft.incorrectAnswer1.value, draft.incorrectAnswer2.value, draft.incorrectAnswer3.value])
        if (answerError) {
          draft.correctAnswer.hasErrors = true
          draft.correctAnswer.message = answerError
        }
      }
      // if no fields have an error then submit the form
      if (!draft.category.hasErrors && !draft.question.hasErrors && !draft.correctAnswer.hasErrors && !draft.incorrectAnswer1.hasErrors && !draft.incorrectAnswer2.hasErrors && !draft.incorrectAnswer3.hasErrors) {
        draft.submitCount++
      }
      return
    case "saveRequestStarted":
      draft.isSaving = true
      return
    case "saveRequestFinished":
      draft.isSaving = false
      return
    case "clearFields":
      draft.question.value = ""
      draft.correctAnswer.value = ""
      draft.incorrectAnswer1.value = ""
      draft.incorrectAnswer2.value = ""
      draft.incorrectAnswer3.value = ""

      return
  }
}

interface AddQuestionFormPropTypes {
  categories: Category[]
}

const AddQuestionForm = ({ categories }: AddQuestionFormPropTypes) => {
  const CategoryInputRef = useRef<HTMLSelectElement>(null)
  const flash = useFlash()
  const navigate = useNavigate()
  const [state, dispatch] = useImmerReducer(ourReducer, initialState)

  useEffect(() => {
    if (!state.submitCount) return
    let cancelled = false
    dispatch({ type: "saveRequestStarted" })
    api
      .createQuestion({
        category_id: Number(state.category.value),
        question: state.question.value.trim(),
        correct_answer: state.correctAnswer.value.trim(),
        incorrect_answers: [state.incorrectAnswer1.value.trim(), state.incorrectAnswer2.value.trim(), state.incorrectAnswer3.value.trim()]
      })
      .then(() => {
        if (cancelled) return
        flash("New Question Added")
        dispatch({ type: "clearFields" })
        CategoryInputRef.current?.focus()
      })
      .catch((err: unknown) => !cancelled && flash(errorMessages(err, "New question could not be added")))
      .finally(() => !cancelled && dispatch({ type: "saveRequestFinished" }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.submitCount])

  const newQuestionHandler = (e: React.FormEvent) => {
    e.preventDefault()
    dispatch({ type: "submitForm" })
  }

  return (
    <>
      <div style={{ padding: "1rem 0" }}>
        <Link to="/manage"> &#8592; Back to Manage</Link>
      </div>
      <SectionNarrow>
        <SectionTitle>Add New Question</SectionTitle>
        <form onSubmit={newQuestionHandler}>
          <FormControl>
            <label className="split" htmlFor="">
              Category
              <BtnSmall type="button" onClick={() => void navigate("/manage/categories/new")} style={{ margin: "0 12px", fontSize: ".6rem" }}>
                Add Category
              </BtnSmall>
            </label>
            <select
              autoFocus
              onChange={e => {
                dispatch({ type: "categoryImmediately", value: e.target.value })
              }}
              name="category"
              id="category"
              ref={CategoryInputRef}
            >
              <option value="">Make a Selection</option>

              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {state.category.hasErrors && <LiveValidateMessage>{state.category.message}</LiveValidateMessage>}
          </FormControl>

          <FormControl>
            <label htmlFor="">Question</label>
            <textarea
              value={state.question.value}
              onChange={e => {
                dispatch({ type: "questionImmediately", value: e.target.value })
              }}
              aria-label="Question"
              name="question"
              rows={3}
              autoComplete="off"
            />
            {state.question.hasErrors && <LiveValidateMessage>{state.question.message}</LiveValidateMessage>}
          </FormControl>
          <FormControl>
            <label htmlFor="correctAnswer">Correct Answer</label>
            <input
              value={state.correctAnswer.value}
              onChange={e => {
                dispatch({ type: "correctAnswerImmediately", value: e.target.value })
              }}
              aria-label="Correct Answer"
              name="correctAnswer"
              type="text"
              autoComplete="off"
            />
            {state.correctAnswer.hasErrors && <LiveValidateMessage>{state.correctAnswer.message}</LiveValidateMessage>}
          </FormControl>
          <FormControl>
            <label htmlFor="incorrectAnswer1">Incorrect Answer 1</label>
            <input
              value={state.incorrectAnswer1.value}
              onChange={e => {
                dispatch({ type: "incorrectAnswer1Immediately", value: e.target.value })
              }}
              aria-label="incorrectAnswer1"
              name="incorrectAnswer1"
              type="text"
              autoComplete="off"
            />
            {state.incorrectAnswer1.hasErrors && <LiveValidateMessage>{state.incorrectAnswer1.message}</LiveValidateMessage>}
          </FormControl>
          <FormControl>
            <label htmlFor="">Incorrect Answer 2</label>
            <input
              value={state.incorrectAnswer2.value}
              onChange={e => {
                dispatch({ type: "incorrectAnswer2Immediately", value: e.target.value })
              }}
              aria-label="incorrectAnswer2"
              name="incorrectAnswer2"
              type="text"
              autoComplete="off"
            />
            {state.incorrectAnswer2.hasErrors && <LiveValidateMessage>{state.incorrectAnswer2.message}</LiveValidateMessage>}
          </FormControl>
          <FormControl>
            <label htmlFor="">Incorrect Answer 3</label>
            <input
              value={state.incorrectAnswer3.value}
              onChange={e => {
                dispatch({ type: "incorrectAnswer3Immediately", value: e.target.value })
              }}
              aria-label="incorrectAnswer3"
              name="incorrectAnswer3"
              type="text"
              autoComplete="off"
            />
            {state.incorrectAnswer3.hasErrors && <LiveValidateMessage>{state.incorrectAnswer3.message}</LiveValidateMessage>}
          </FormControl>
          <BtnPrimary type="submit" disabled={state.isSaving}>{state.isSaving ? "Saving..." : "Submit"}</BtnPrimary>
        </form>
      </SectionNarrow>
    </>
  )
}

export default AddQuestionForm
