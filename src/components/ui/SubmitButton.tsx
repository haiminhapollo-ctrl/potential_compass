"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./Button";

interface SubmitButtonProps extends ComponentProps<typeof Button> {
  pendingText?: ReactNode;
}

/**
 * Nut submit co phan hoi tuc thi cho <form action={serverAction}>.
 * Tu dong khoa nut va hien trang thai dang xu ly ngay khi bam (khong cho server).
 */
export function SubmitButton({ children, pendingText, disabled, ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={disabled || pending} aria-busy={pending} {...props}>
      {pending ? (
        <>
          <span
            className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden
          />
          {pendingText ?? children}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
