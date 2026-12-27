import type { ReactNode } from "react"
import { Link } from "react-router"
import { FiArrowLeft } from "react-icons/fi"

type PageHeaderProps = {
  title: string
  description?: ReactNode
  back?: { to: string; label: string }
}

const PageHeader = ({ title, description, back }: PageHeaderProps) => (
  <div className="mb-6">
    {back && (
      <Link to={back.to} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <FiArrowLeft aria-hidden /> {back.label}
      </Link>
    )}
    <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
    {description && <p className="mt-2 text-muted-foreground">{description}</p>}
  </div>
)

export default PageHeader
