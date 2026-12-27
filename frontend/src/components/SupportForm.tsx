import { useEffect, useRef } from "react"
import { useNavigate } from "react-router"
import { useImmerReducer } from "use-immer"
import { api, errorMessages } from "../api/client"
import { useFlash } from "../store/GlobalContext"

// styles
import { inputClass, textareaClass } from "../lib/ui"
import Button from "./ui/Button"
import Card from "./ui/Card"
import Field from "./ui/Field"

type SupportFormActionTypes =
  | { type: "clearFields" } //
  | { type: "nameCheck"; value: string } //
  | { type: "nameAfterDelay"; value?: string } //
  | { type: "emailCheck"; value: string } //
  | { type: "emailAfterDelay"; value?: string } //
  | { type: "messageCheck"; value: string } //
  | { type: "saveRequestStarted" } //
  | { type: "saveRequestFinished" } //
  | { type: "submitRequest" }

interface InitialStateType {
  name: {
    value: string
    hasErrors: boolean
    message: string
  }
  email: {
    value: string
    hasErrors: boolean
    message: string
  }
  message: {
    value: string
    hasErrors: boolean
    message: string
  }
  isSaving: boolean
  sendCount: number
}

const MESSAGE_MAX = 1000
// Only a quick check; the API does the full validation.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const initialState: InitialStateType = {
  name: { value: "", hasErrors: false, message: "" },
  email: { value: "", hasErrors: false, message: "" },
  message: { value: "", hasErrors: false, message: "" },
  isSaving: false,
  sendCount: 0
}

function supportReducer(draft: InitialStateType, action: SupportFormActionTypes) {
  switch (action.type) {
    case "nameCheck":
      draft.name.hasErrors = false
      draft.name.value = action.value

      if (draft.name.value.length > 50) {
        draft.name.hasErrors = true
        draft.name.message = "Enter a shorter name"
      }
      return
    case "nameAfterDelay":
      draft.name.hasErrors = false
      if (draft.name.value.trim().length < 2) {
        draft.name.hasErrors = true
        draft.name.message = "Enter a longer name"
      }
      return
    case "emailCheck":
      draft.email.hasErrors = false
      draft.email.value = action.value
      if (draft.email.value.length > 100) {
        draft.email.hasErrors = true
        draft.email.message = "Enter a shorter email"
      }
      return
    case "emailAfterDelay":
      draft.email.hasErrors = false
      if (!EMAIL_PATTERN.test(draft.email.value.trim())) {
        draft.email.hasErrors = true
        draft.email.message = "You must provide a valid email address"
      }
      return
    case "messageCheck":
      draft.message.hasErrors = false
      draft.message.value = action.value

      if (draft.message.value.length > MESSAGE_MAX) {
        draft.message.hasErrors = true
        draft.message.message = "Enter a shorter message"
      }
      return
    case "submitRequest":
      if (draft.name.value.trim().length < 2) {
        draft.name.hasErrors = true
        draft.name.message = draft.name.value.trim() ? "Enter a longer name" : "Enter a name"
      }
      if (!draft.email.value.trim()) {
        draft.email.hasErrors = true
        draft.email.message = "Enter an email"
      } else if (!EMAIL_PATTERN.test(draft.email.value.trim())) {
        draft.email.hasErrors = true
        draft.email.message = "You must provide a valid email address"
      }
      if (!draft.message.value.trim()) {
        draft.message.hasErrors = true
        draft.message.message = "Enter a message"
      }
      if (!draft.name.hasErrors && !draft.email.hasErrors && !draft.message.hasErrors) {
        draft.sendCount++
      }
      return
    case "saveRequestStarted":
      draft.isSaving = true
      return
    case "saveRequestFinished":
      draft.isSaving = false
      return
    case "clearFields":
      draft.name.value = ""
      draft.email.value = ""
      draft.message.value = ""
      return
  }
}

const SupportForm = () => {
  const flash = useFlash()
  const navigate = useNavigate()

  const faxRef = useRef<HTMLInputElement>(null)
  const [state, dispatch] = useImmerReducer(supportReducer, initialState)

  // username validation after delay
  useEffect(() => {
    if (state.name.value) {
      const delay = setTimeout(() => dispatch({ type: "nameAfterDelay" }), 800)
      return () => clearTimeout(delay)
    }
    //eslint-disable-next-line
  }, [state.name.value])

  // email validation after delay
  useEffect(() => {
    if (state.email.value) {
      const delay = setTimeout(() => dispatch({ type: "emailAfterDelay" }), 800)
      return () => clearTimeout(delay)
    }
    //eslint-disable-next-line
  }, [state.email.value])

  useEffect(() => {
    if (!state.sendCount) return
    let cancelled = false
    dispatch({ type: "saveRequestStarted" })
    api
      .support(state.name.value, state.email.value.trim(), state.message.value, faxRef.current?.value ?? "")
      .then(() => {
        if (cancelled) return
        flash("Your message has been sent")
        dispatch({ type: "clearFields" })
        void navigate("/")
      })
      .catch((err: unknown) => !cancelled && flash(errorMessages(err, "Message could not be sent")))
      .finally(() => !cancelled && dispatch({ type: "saveRequestFinished" }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.sendCount])

  function submitHandler(e: React.FormEvent) {
    e.preventDefault()
    dispatch({ type: "nameCheck", value: state.name.value })
    dispatch({ type: "emailCheck", value: state.email.value })
    dispatch({ type: "messageCheck", value: state.message.value })
    dispatch({ type: "submitRequest" })
  }

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={submitHandler} className="space-y-5">
        <Field id="name" label="Name" error={state.name.hasErrors && state.name.message}>
          {props => (
            <input
              {...props}
              autoFocus
              autoComplete="name"
              type="text"
              className={inputClass}
              value={state.name.value}
              onChange={e => dispatch({ type: "nameCheck", value: e.target.value })}
            />
          )}
        </Field>
        <Field id="email" label="Email" error={state.email.hasErrors && state.email.message}>
          {props => (
            <input
              {...props}
              autoComplete="email"
              type="text"
              className={inputClass}
              value={state.email.value}
              onChange={e => dispatch({ type: "emailCheck", value: e.target.value })}
            />
          )}
        </Field>
        <Field id="message" label="Your Message" error={state.message.hasErrors && state.message.message}>
          {props => (
            <textarea
              {...props}
              rows={8}
              className={textareaClass}
              value={state.message.value}
              onChange={e => dispatch({ type: "messageCheck", value: e.target.value })}
            />
          )}
        </Field>
        {/* Honeypot: hidden from people and screen readers. Bots that fill in every field give themselves away. */}
        <div hidden>
          <label htmlFor="fax">Leave this empty</label>
          <input ref={faxRef} id="fax" name="fax" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        <Button type="submit" disabled={state.isSaving}>
          {state.isSaving ? "Sending..." : "Submit"}
        </Button>
      </form>
    </Card>
  )
}

export default SupportForm
