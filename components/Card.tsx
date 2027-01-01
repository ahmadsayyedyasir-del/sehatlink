export function Card({ className = "", ...props }: React.ComponentProps<"section">) {
  return <section className={`rounded-xl border border-line bg-white p-6 ${className}`} {...props} />;
}
