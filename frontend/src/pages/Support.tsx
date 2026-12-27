import { useEffect } from "react"
import { useAppDispatch } from "../store/GlobalContext"
import SupportForm from "../components/SupportForm"
import PageHeader from "../components/ui/PageHeader"

const Support = () => {
  const appDispatch = useAppDispatch()
  useEffect(() => {
    appDispatch({ type: "gameReset" })
  }, [appDispatch])

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader title="Support" description="See an Error? Need Assistance? Please complete the form below." />
      <SupportForm />
    </div>
  )
}

export default Support
