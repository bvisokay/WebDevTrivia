import { api, errorMessages } from "../../api/client"
import { useFlash } from "../../store/GlobalContext"
import ProfileForm, { type PasswordChange } from "./ProfileForm"
import Card from "../ui/Card"

const UserProfile = () => {
  const flash = useFlash()

  async function changePasswordHandler({ oldPassword, newPassword }: PasswordChange): Promise<boolean> {
    try {
      await api.changePassword(oldPassword, newPassword)
      flash("Password updated")
      return true
    } catch (err) {
      flash(errorMessages(err, "Password could not be updated"))
      return false
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="mb-5 text-lg font-semibold">Update Password</h2>
      <ProfileForm onChangePassword={changePasswordHandler} />
    </Card>
  )
}

export default UserProfile
