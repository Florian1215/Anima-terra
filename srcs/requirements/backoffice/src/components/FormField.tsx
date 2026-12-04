import {InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes} from "react";

export const fieldClass = "w-full px-4 py-2.5 bg-black/25 border border-bbeige text-beige rounded-xl transition-colors duration-150 hover:border-light-beige focus:outline-none focus:border-orange [color-scheme:dark] [&>option]:bg-brown [&>optgroup]:bg-brown";

interface iFieldProps {
    label: string
    name: string
    required?: boolean
    error?: string
    hint?: ReactNode
    children: ReactNode
}

export function Field({label, name, required, error, hint, children}: iFieldProps) {
    return (<div>
        <label htmlFor={name} className="block text-beige text-sm font-semibold mb-1.5">
            {label} {required && <span className="text-orange">*</span>}
        </label>
        {children}
        {hint && !error && <p className="text-light-beige text-sm mt-1.5">{hint}</p>}
        {error && <p className="text-light-red text-sm mt-1.5">{error}</p>}
    </div>);
}

type InputProps = Omit<iFieldProps, "children"> & InputHTMLAttributes<HTMLInputElement>;

export function Input({label, name, required, error, hint, className = "", ...props}: InputProps) {
    return (<Field label={label} name={name} required={required} error={error} hint={hint}>
        <input id={name} name={name} required={required} className={`${fieldClass} ${className}`} {...props}/>
    </Field>);
}

type SelectProps = Omit<iFieldProps, "children"> & SelectHTMLAttributes<HTMLSelectElement> & {children: ReactNode};

export function Select({label, name, required, error, hint, children, ...props}: SelectProps) {
    return (<Field label={label} name={name} required={required} error={error} hint={hint}>
        <select id={name} name={name} required={required} className={fieldClass} {...props}>{children}</select>
    </Field>);
}

type TextareaProps = Omit<iFieldProps, "children"> & TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({label, name, required, error, hint, rows = 3, ...props}: TextareaProps) {
    return (<Field label={label} name={name} required={required} error={error} hint={hint}>
        <textarea id={name} name={name} required={required} rows={rows} className={fieldClass} {...props}/>
    </Field>);
}
