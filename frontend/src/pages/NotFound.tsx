import { Link } from "react-router"
import styled from "styled-components"
import { SectionTitle, SectionNarrow, SectionDivider, SectionText } from "../styles/GlobalComponents"

const FlexParent = styled.div`
  display: flex;
  height: 400px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
`

const NotFoundPage = () => {
  return (
    <SectionNarrow>
      <FlexParent>
        <SectionTitle>Not Found</SectionTitle>
        <SectionDivider />
        <SectionText>
          Head back to the{" "}
          <Link to="/" className="with-color">
            homepage
          </Link>{" "}
          for a fresh start.
        </SectionText>
      </FlexParent>
    </SectionNarrow>
  )
}
export default NotFoundPage
