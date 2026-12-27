import { useState } from "react"
import { inputClass } from "../../lib/ui"
import Button from "../ui/Button"
import Field from "../ui/Field"

export type PasswordChange = { oldPassword: string; newPassword: string }

const MIN_PASSWORD = 8

type ProfileFormProps = {
  onChangePassword: (arg: PasswordChange) => Promise<boolean>
}

const ProfileForm = ({ onChangePassword }: ProfileFormProps) => {
  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  async function submitHandler(e: React.FormEvent) {
    e.preventDefault()
    if (newPassword.length < MIN_PASSWORD) {
      setError(`New password must be at least ${MIN_PASSWORD} characters`)
      return
    }
    setError("")
    setSaving(true)
    if (await onChangePassword({ oldPassword, newPassword })) {
      setOldPassword("")
      setNewPassword("")
    }
    setSaving(false)
  }

  return (
    <form onSubmit={e => void submitHandler(e)} className="space-y-5">
      <Field id="old-password" label="Old Password">
        {props => (
          <input
            {...props}
            type="password"
            autoComplete="current-password"
            required
            className={inputClass}
            value={oldPassword}
            onChange={e => setOldPassword(e.target.value)}
          />
        )}
      </Field>
      <Field id="new-password" label="New Password" error={error}>
        {props => (
          <input
            {...props}
            type="password"
            autoComplete="new-password"
            required
            className={inputClass}
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
          />
        )}
      </Field>
      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Change Password"}
      </Button>
    </form>
  )
}

export default ProfileForm
