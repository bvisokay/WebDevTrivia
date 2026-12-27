const Loading = ({ label = "Loading..." }: { label?: string }) => (
  <p role="status" className="m-auto text-muted-foreground">
    {label}
  </p>
)

export default Loading
