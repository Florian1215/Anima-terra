"use client";

import {useState} from "react";
import Button, {ButtonVariant} from "@/components/Button";

export default function CopyButton({text, label, variant = "outline", size = "sm"}: {text: string, label: string, variant?: ButtonVariant, size?: "sm" | "md"}) {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return <Button variant={variant} size={size} onClick={copy}>{copied ? "Copié ✓" : label}</Button>;
}
