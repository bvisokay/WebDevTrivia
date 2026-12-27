import NewCategoryForm from "../components/NewCategoryForm/NewCategoryForm"
import PageHeader from "../components/ui/PageHeader"

const AddCategory = () => {
  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader title="Add New Category" back={{ to: "/manage", label: "Back to Manage" }} />
      <NewCategoryForm />
    </div>
  )
}

export default AddCategory
