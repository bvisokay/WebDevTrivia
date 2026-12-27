import { Link } from "react-router"
import Card from "../components/ui/Card"
import PageHeader from "../components/ui/PageHeader"
import { linkClass } from "../lib/ui"

const HelpPage = () => {
  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader title="Help" />
      <Card className="divide-y *:p-5 sm:*:p-6">
        <section>
          <h2 className="text-lg font-semibold">Change Category</h2>
          <p className="mt-1 text-muted-foreground">From the home screen, hit the settings button and select a category from the dropdown.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold">Change the Number of Questions</h2>
          <p className="mt-1 text-muted-foreground">From the home screen, hit the settings button and select a number from the dropdown.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold">Get Help</h2>
          <p className="mt-1 text-muted-foreground">
            Visit the{" "}
            <Link to="/support" className={linkClass}>
              support page
            </Link>{" "}
            and complete the form.
          </p>
        </section>
      </Card>
    </div>
  )
}
export default HelpPage
