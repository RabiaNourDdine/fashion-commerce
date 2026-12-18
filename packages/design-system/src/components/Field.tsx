import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from './cx';

const control =
  'w-full rounded-control border border-line-strong bg-surface px-3 text-ink placeholder:text-ink-muted ' +
  'focus-visible:border-accent aria-invalid:border-danger disabled:opacity-60';

interface FieldShellProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optionalLabel?: string;
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}

/** Label + control + hint/error, wired for screen readers. */
export function Field({ label, hint, error, required, optionalLabel, children }: FieldShellProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {!required && optionalLabel ? (
          <span className="ms-1 font-normal text-ink-muted">({optionalLabel})</span>
        ) : null}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type Common = { label: string; hint?: string; error?: string; optionalLabel?: string };

export function TextField({
  label,
  hint,
  error,
  optionalLabel,
  required,
  className,
  ...input
}: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      optionalLabel={optionalLabel}
    >
      {({ id, describedBy, invalid }) => (
        <input
          id={id}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cx(control, 'min-h-11', className)}
          {...input}
        />
      )}
    </Field>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  optionalLabel,
  required,
  className,
  ...input
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      optionalLabel={optionalLabel}
    >
      {({ id, describedBy, invalid }) => (
        <textarea
          id={id}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cx(control, 'min-h-24 py-2', className)}
          {...input}
        />
      )}
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  optionalLabel,
  required,
  className,
  children,
  ...select
}: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      optionalLabel={optionalLabel}
    >
      {({ id, describedBy, invalid }) => (
        <select
          id={id}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cx(control, 'min-h-11 appearance-auto', className)}
          {...select}
        >
          {children}
        </select>
      )}
    </Field>
  );
}

export function Checkbox({
  label,
  className,
  ...input
}: { label: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return (
    <label className={cx('flex min-h-11 cursor-pointer items-center gap-3 text-ink', className)}>
      <input type="checkbox" className="size-5 accent-[var(--fc-accent)]" {...input} />
      <span>{label}</span>
    </label>
  );
}

export interface ChoiceOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  disabled?: boolean;
}

/** Radio group rendered as selectable rows (delivery method, payment method…). */
export function ChoiceGroup({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: ChoiceOption[];
  value: string;
  onChange?: (value: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm font-medium text-ink">{legend}</legend>
      {options.map((o) => (
        <label
          key={o.value}
          className={cx(
            'flex cursor-pointer items-start gap-3 rounded-control border p-4 transition',
            'border-line bg-surface has-[:checked]:border-accent has-[:checked]:bg-accent-soft',
            o.disabled && 'cursor-not-allowed opacity-60',
          )}
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            // Controlled when the caller handles changes; plain HTML otherwise (server-rendered forms).
            {...(onChange
              ? { checked: value === o.value, onChange: () => onChange(o.value) }
              : { defaultChecked: value === o.value })}
            disabled={o.disabled}
            className="mt-1 size-4 accent-[var(--fc-accent)]"
          />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-medium text-ink">{o.label}</span>
            {o.description ? <span className="text-sm text-ink-muted">{o.description}</span> : null}
          </span>
          {o.aside ? <span className="text-sm font-medium text-ink">{o.aside}</span> : null}
        </label>
      ))}
    </fieldset>
  );
}
