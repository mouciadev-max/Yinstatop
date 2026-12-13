interface FormFieldProps {
  label: string;
  htmlFor?: string;
  helper?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export default function FormField({
  label,
  htmlFor,
  helper,
  error,
  required = false,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={`mb-4 ${className ?? ""}`}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
        {label}
        {required && <span className="ml-1 text-[var(--color-accent)]">*</span>}
      </label>
      {children}
      {error && <p id={htmlFor ? `${htmlFor}-error` : undefined} className="mt-1 text-xs text-[var(--color-error)]">{error}</p>}
      {helper && !error && <p id={htmlFor ? `${htmlFor}-help` : undefined} className="mt-1 text-xs text-[var(--color-muted)]">{helper}</p>}
    </div>
  );
}
