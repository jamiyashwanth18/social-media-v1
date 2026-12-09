import * as React from "react";

import * as UI from "@/lib/ui";

const { Button } = UI;

type AuthPromptProps = {
  message: React.ReactNode;
  onSignIn: () => void;
  signInLabel?: string;
  onDismiss?: () => void;
  dismissLabel?: string;
  trailing?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  messageClassName?: string;
  messageStyle?: React.CSSProperties;
  signInClassName?: string;
  signInStyle?: React.CSSProperties;
  dismissClassName?: string;
  dismissStyle?: React.CSSProperties;
  containerProps?: React.HTMLAttributes<HTMLDivElement>;
};

// Shared "sign in to do that" prompt (AC-025): a logged-out visitor can read a post, a
// profile or the explore timeline without ever seeing this (AC-024). It only appears
// once a visitor tries to like, reply, follow or report, and it never blocks reading --
// dismissing it (when `onDismiss` is given) leaves the visitor exactly where they were.
export function AuthPrompt({
  message,
  onSignIn,
  signInLabel = "Sign in or register",
  onDismiss,
  dismissLabel = "Keep reading",
  trailing,
  className,
  style,
  messageClassName,
  messageStyle,
  signInClassName,
  signInStyle,
  dismissClassName,
  dismissStyle,
  containerProps,
}: AuthPromptProps) {
  return (
    <div className={className} style={style} {...containerProps}>
      <p className={messageClassName} style={messageStyle}>
        {message}
      </p>
      <span className="flex gap-2">
        {onDismiss ? (
          <Button
            type="button"
            variant="ghost"
            onClick={onDismiss}
            className={dismissClassName}
            style={dismissStyle}
          >
            {dismissLabel}
          </Button>
        ) : null}
        <Button type="button" onClick={onSignIn} className={signInClassName} style={signInStyle}>
          {signInLabel}
        </Button>
        {trailing}
      </span>
    </div>
  );
}
