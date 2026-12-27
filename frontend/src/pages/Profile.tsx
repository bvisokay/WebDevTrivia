import { Link } from "react-router"
import { useAuth } from "../auth/AuthContext"
import UserProfileComp from "../components/Profile/UserProfile"
import PageHeader from "../components/ui/PageHeader"
import { linkClass } from "../lib/ui"

const Profile = () => {
  const { user } = useAuth()
  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader title="Dashboard" />
      <div className="mb-6 space-y-1">
        <p className="break-words">Signed in as {user?.email}.</p>
        <p>
          <Link to="/manage" className={linkClass}>
            Manage all questions and categories
          </Link>
        </p>
      </div>
      <UserProfileComp />
    </div>
  )
}

export default Profile
