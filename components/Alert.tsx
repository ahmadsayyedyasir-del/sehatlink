const tones = {
  error: "border-danger text-danger",
  success: "border-primary text-primary",
};

export function Alert({ tone = "error", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-lg border bg-white px-3 py-2 ${tones[tone]}`}>
      {children}
    </p>
  );
}
