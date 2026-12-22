import { Link } from "react-router"
import NewCategoryForm from "../components/NewCategoryForm/NewCategoryForm"
import { SectionNarrow } from "../styles/GlobalComponents"

const AddCategory = () => {
  return (
    <SectionNarrow>
      <div style={{ padding: "1rem 1rem", alignItems: "start" }}>
        <Link to="/manage"> &#8592; Back to Manage</Link>
      </div>
      <NewCategoryForm />
    </SectionNarrow>
  )
}

export default AddCategory
