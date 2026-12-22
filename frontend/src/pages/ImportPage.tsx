import { Link } from "react-router"
import Import from "../components/Import"

const ImportPage = () => {
  return (
    <div>
      <div style={{ padding: "1rem 0" }}>
        <Link to="/manage"> &#8592; Back to Manage</Link>
      </div>
      <Import />
    </div>
  )
}
export default ImportPage
