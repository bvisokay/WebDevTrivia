import { Link } from "react-router"
import { useAuth } from "../auth/AuthContext"
import UserProfileComp from "../components/Profile/UserProfile"
import { SectionNarrow, SectionTitle, SectionText } from "../styles/GlobalComponents"

const Profile = () => {
  const { user } = useAuth()
  return (
    <SectionNarrow>
      <SectionTitle>Hey There!</SectionTitle>
      <SectionText>Signed in as {user?.email}.</SectionText>
      <SectionText>
        Manage all questions and categories{" "}
        <Link to="/manage" className="textLink">
          here
        </Link>
        .
      </SectionText>

      <UserProfileComp />
    </SectionNarrow>
  )
}

export default Profile
