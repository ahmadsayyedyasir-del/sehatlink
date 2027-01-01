import { useId } from "react";

export function Select({
  label,
  options,
  ...props
}: React.ComponentProps<"select"> & { label: string; options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <select
        id={id}
        className="mt-1 min-h-11 w-full rounded-lg border border-line bg-white px-3"
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
