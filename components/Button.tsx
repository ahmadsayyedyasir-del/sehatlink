const styles = {
  primary: "bg-primary text-white",
  secondary: "border border-line bg-white",
};

/** Also used for links that look like buttons. */
export function buttonClass(variant: keyof typeof styles = "primary") {
  return `inline-flex min-h-11 items-center justify-center rounded-lg px-4 disabled:opacity-60 ${styles[variant]}`;
}

export function Button({
  variant,
  className = "",
  ...props
}: React.ComponentProps<"button"> & { variant?: keyof typeof styles }) {
  return <button className={`${buttonClass(variant)} ${className}`} {...props} />;
}
