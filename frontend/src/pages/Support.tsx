import { useEffect } from "react"
import { useAppDispatch } from "../store/GlobalContext"
import SupportForm from "../components/SupportForm"
import { SectionTitle, SectionText, SectionNarrow, SectionDivider } from "../styles/GlobalComponents"

const Support = () => {
  const appDispatch = useAppDispatch()
  useEffect(() => {
    appDispatch({ type: "gameReset" })
  }, [appDispatch])

  return (
    <div>
      <SectionNarrow style={{ backgroundColor: "transparent" }}>
        <SectionTitle>Support</SectionTitle>
        <SectionDivider />
        <SectionText>See an Error&#63; Need Assistance&#63; Please complete the form below.</SectionText>
      </SectionNarrow>

      <SupportForm />
    </div>
  )
}

export default Support
