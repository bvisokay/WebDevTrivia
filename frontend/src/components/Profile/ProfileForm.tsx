import { useState } from "react"
import { FormControl, LiveValidateMessage } from "../../styles/GlobalComponents"
import { BtnPrimary } from "../../styles/GlobalComponents/Button"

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
    <form onSubmit={e => void submitHandler(e)}>
      <FormControl>
        <label htmlFor="old-password">Old Password</label>
        <input
          id="old-password"
          type="password"
          autoComplete="current-password"
          required
          value={oldPassword}
          onChange={e => setOldPassword(e.target.value)}
          placeholder="Old password"
        />
      </FormControl>
      <FormControl>
        <label htmlFor="new-password">New Password</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          placeholder="New password"
        />
        {error && <LiveValidateMessage>{error}</LiveValidateMessage>}
      </FormControl>
      <BtnPrimary type="submit" disabled={saving}>
        {saving ? "Saving..." : "Change Password"}
      </BtnPrimary>
    </form>
  )
}

export default ProfileForm
