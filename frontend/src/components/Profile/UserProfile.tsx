import { api, errorMessages } from "../../api/client"
import { useFlash } from "../../store/GlobalContext"
import ProfileForm, { type PasswordChange } from "./ProfileForm"
import { SectionTitle } from "../../styles/GlobalComponents"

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
    <>
      <SectionTitle>Update Password</SectionTitle>
      <ProfileForm onChangePassword={changePasswordHandler} />
    </>
  )
}

export default UserProfile
