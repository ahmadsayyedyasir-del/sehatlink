export function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-lg border border-primary px-2 text-primary">{children}</span>
  );
}
