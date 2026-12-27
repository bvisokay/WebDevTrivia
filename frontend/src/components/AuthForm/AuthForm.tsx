import { useState } from "react"
import { useAuth } from "../../auth/AuthContext"
import { errorMessages } from "../../api/client"
import { useFlash } from "../../store/GlobalContext"
import { inputClass } from "../../lib/ui"
import Button from "../ui/Button"
import Card from "../ui/Card"
import Field from "../ui/Field"
import PageHeader from "../ui/PageHeader"

// Accounts are created by an operator with `trivia-admin create-admin`; there is no public signup.
// On success the auth context updates and pages/Login redirects.
const AuthForm = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const { login } = useAuth()
  const flash = useFlash()

  async function submitHandler(event: React.FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    try {
      await login(email, password)
    } catch (err) {
      flash(errorMessages(err, "Login failed"))
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <PageHeader title="Login" description="For site admins. You don't need an account to play." />
      <Card className="p-5 sm:p-6">
        <form onSubmit={e => void submitHandler(e)} className="space-y-5">
          <Field id="email" label="Email">
            {props => (
              <input
                {...props}
                autoFocus
                autoComplete="username"
                type="email"
                required
                className={inputClass}
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            )}
          </Field>
          <Field id="password" label="Password">
            {props => (
              <input
                {...props}
                autoComplete="current-password"
                type="password"
                required
                className={inputClass}
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            )}
          </Field>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Logging in..." : "Login"}
          </Button>
        </form>
      </Card>
    </div>
  )
}

export default AuthForm
