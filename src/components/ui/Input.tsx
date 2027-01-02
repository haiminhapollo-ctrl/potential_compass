import type { InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, id, className = "", ...props }: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-2 block text-sm font-medium text-[#1D1D1F]">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`field-input ${error ? "border-status-error focus-visible:border-status-error focus-visible:outline-status-error" : ""} ${className}`}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-status-error-deep">
          {error}
        </p>
      )}
    </div>
  );
}
