import Import from "../components/Import"
import PageHeader from "../components/ui/PageHeader"

const ImportPage = () => {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <PageHeader title="Import Questions" back={{ to: "/manage", label: "Back to Manage" }} />
      <Import />
    </div>
  )
}
export default ImportPage
