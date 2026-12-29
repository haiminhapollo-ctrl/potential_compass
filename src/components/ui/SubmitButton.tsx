"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./Button";

interface SubmitButtonProps extends ComponentProps<typeof Button> {
  pendingText?: ReactNode;
}

// Instant pending state via disabled styling and text swap — zero animate-spin.
export function SubmitButton({ children, pendingText, disabled, ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={disabled || pending} aria-busy={pending} {...props}>
      {pending ? (pendingText ?? "Đang gửi…") : children}
    </Button>
  );
}
