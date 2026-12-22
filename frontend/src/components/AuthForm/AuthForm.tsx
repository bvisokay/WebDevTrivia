import { useState } from "react"
import { useAuth } from "../../auth/AuthContext"
import { errorMessages } from "../../api/client"
import { useFlash } from "../../store/GlobalContext"
import { SectionNarrow, FormControl, SectionTitle } from "../../styles/GlobalComponents"
import { BtnPrimary } from "../../styles/GlobalComponents/Button"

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
    <SectionNarrow>
      <SectionTitle>Login</SectionTitle>
      <form onSubmit={e => void submitHandler(e)}>
        <FormControl>
          <label htmlFor="email">Email</label>
          <input autoFocus autoComplete="username" type="email" id="email" required value={email} onChange={e => setEmail(e.target.value)} />
        </FormControl>
        <FormControl>
          <label htmlFor="password">Password</label>
          <input
            autoComplete="current-password"
            type="password"
            id="password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </FormControl>
        <BtnPrimary type="submit" disabled={submitting}>
          {submitting ? "Logging in..." : "Login"}
        </BtnPrimary>
      </form>
    </SectionNarrow>
  )
}

export default AuthForm
