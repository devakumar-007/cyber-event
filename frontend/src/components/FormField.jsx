import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const baseInputClasses =
  "w-full rounded-xl border bg-[#0B1326]/85 px-3.5 py-2.5 text-sm text-[#EAF0FF] placeholder-[#677691] transition focus:bg-[#0E172E] focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60";

const stateClasses = (error) =>
  error
    ? "border-[#FF5470]/70 focus:border-[#FF5470] focus:ring-[#FF5470]/25"
    : "border-[#9CAAC2]/18 focus:border-[#00D9FF]/70 focus:ring-[#00D9FF]/20";

export function InputField({
  label,
  id,
  error,
  hint,
  icon: Icon,
  className = "",
  ...props
}) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-semibold tracking-wide text-[#9CAAC2]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7E9B]" />
        )}
        <input
          id={id}
          className={`${baseInputClasses} ${stateClasses(error)} ${
            Icon ? "pl-10" : ""
          }`}
          {...props}
        />
      </div>
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-[#FF6B85]">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-[#7384A1]">{hint}</p>
      ) : null}
    </div>
  );
}

export function PasswordField({
  label,
  id,
  error,
  icon: Icon,
  className = "",
  ...props
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-semibold tracking-wide text-[#9CAAC2]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7E9B]" />
        )}
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={`${baseInputClasses} ${stateClasses(error)} pr-11 ${
            Icon ? "pl-10" : ""
          }`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#7B8BA8] transition hover:text-[#00D9FF] cursor-pointer"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && (
        <p className="mt-1.5 text-xs font-medium text-[#FF6B85]">{error}</p>
      )}
    </div>
  );
}

export function SelectField({
  label,
  id,
  options = [],
  placeholder = "Select an option",
  error,
  className = "",
  ...props
}) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-semibold tracking-wide text-[#9CAAC2]"
        >
          {label}
        </label>
      )}
      <select
        id={id}
        className={`${baseInputClasses} ${stateClasses(error)} cursor-pointer`}
        {...props}
      >
        <option value="" className="bg-[#111A30] text-[#9CAAC2]">
          {placeholder}
        </option>
        {options.map((opt) => (
          <option
            key={typeof opt === "string" ? opt : opt.value}
            value={typeof opt === "string" ? opt : opt.value}
            className="bg-[#111A30] text-[#EAF0FF]"
          >
            {typeof opt === "string" ? opt : opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="mt-1.5 text-xs font-medium text-[#FF6B85]">{error}</p>
      )}
    </div>
  );
}

export function TextareaField({
  label,
  id,
  error,
  hint,
  rows = 4,
  className = "",
  ...props
}) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-semibold tracking-wide text-[#9CAAC2]"
        >
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={`${baseInputClasses} ${stateClasses(error)} resize-y`}
        {...props}
      />
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-[#FF6B85]">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-[#7384A1]">{hint}</p>
      ) : null}
    </div>
  );
}
