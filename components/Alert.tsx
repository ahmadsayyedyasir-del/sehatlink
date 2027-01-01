export function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-lg border border-danger px-3 py-2 text-danger">
      {children}
    </p>
  );
}
