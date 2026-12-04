import Link from "next/link";
import {ButtonHTMLAttributes, ReactNode} from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";

const BASE_CLASS = "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed";

const SIZE_CLASS = {
    md: "px-6 py-2.5",
    sm: "px-4 py-1.5 text-sm",
};

const VARIANT_CLASS: Record<ButtonVariant, string> = {
    primary: "bg-orange text-brown hover:bg-beige",
    secondary: "bg-beige text-brown hover:bg-orange",
    outline: "border-2 border-beige/60 text-beige hover:border-orange hover:bg-orange hover:text-brown",
    ghost: "text-beige hover:text-orange",
    danger: "border-2 border-light-red/60 text-light-red hover:bg-light-red hover:text-brown",
};

interface iButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode
    variant?: ButtonVariant
    size?: keyof typeof SIZE_CLASS
}

export function buttonClass(variant: ButtonVariant = "primary", size: keyof typeof SIZE_CLASS = "md") {
    return `${BASE_CLASS} ${SIZE_CLASS[size]} ${VARIANT_CLASS[variant]}`;
}

export default function Button({children, variant = "primary", size = "md", className = "", type = "button", ...props}: iButtonProps) {
    return <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...props}>{children}</button>;
}

export function LinkButton({children, href, variant = "primary", size = "md", className = "", external}: {children: ReactNode, href: string, variant?: ButtonVariant, size?: keyof typeof SIZE_CLASS, className?: string, external?: boolean}) {
    if (external)
        return <a href={href} className={`${buttonClass(variant, size)} ${className}`}>{children}</a>;
    return <Link href={href} className={`${buttonClass(variant, size)} ${className}`}>{children}</Link>;
}
