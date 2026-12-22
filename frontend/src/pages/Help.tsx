import { Link } from "react-router"
import { SectionNarrow, SectionTitle, SectionText } from "../styles/GlobalComponents"

const HelpPage = () => {
  return (
    <>
      <SectionNarrow>
        <SectionTitle>Change Category</SectionTitle>
        <SectionText>From the home screen, hit the settings button and select a category from the dropdown.</SectionText>
      </SectionNarrow>
      <SectionNarrow>
        <SectionTitle>Change the Number of Questions</SectionTitle>
        <SectionText>From the home screen, hit the settings button and select a number from the dropdown.</SectionText>
      </SectionNarrow>
      <SectionNarrow>
        <SectionTitle>Get Help</SectionTitle>
        <SectionText>
          Visit the <Link to="/support">support page</Link> and complete the form.
        </SectionText>
      </SectionNarrow>
    </>
  )
}
export default HelpPage
