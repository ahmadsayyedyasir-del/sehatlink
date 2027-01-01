const styles = {
  primary: "bg-primary text-white",
  secondary: "border border-line bg-white",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: React.ComponentProps<"button"> & { variant?: keyof typeof styles }) {
  return (
    <button
      className={`min-h-11 rounded-lg px-4 disabled:opacity-60 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
