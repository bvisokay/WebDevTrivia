import type { PropsWithChildren } from "react"
import Header from "./Header"
import Footer from "./Footer"
import FlashMessages from "./FlashMessages"

const Layout = ({ children }: PropsWithChildren) => {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <FlashMessages />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">{children}</main>
      <Footer />
    </div>
  )
}

export default Layout
