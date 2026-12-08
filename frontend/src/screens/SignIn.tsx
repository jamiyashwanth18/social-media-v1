// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

const { Check } = Icons;

const PRODUCT = "Murmur";
const HAIRLINE = "1px solid rgba(255,255,255,0.10)";
const MIN_PASSWORD = 8;
const BIO_MAX = 160;
const USERNAME_MIN = 3;
const USERNAME_MAX = 20;

// Members who already exist in this prototype's directory (sign-in mode only: registration
// is checked against the real directory through POST /auth/register).
const MEMBER_EMAILS = [
  "ilse.vandenberg@posteo.net",
  "noor.hakimi@fastmail.com",
  "tomas.ferreira@proton.me",
];

// The field a 422 validation error names, mapped to the key the form's error state uses.
const FIELD_KEYS = ["email", "username", "displayName", "bio", "password"];

const SHEET = `
.vl-focus:focus-visible { outline: 2px solid var(--vl-accent); outline-offset: 2px; }
.vl-reveal { animation: vl-reveal 220ms ease-out both; }
@keyframes vl-reveal { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .vl-reveal { animation: none; } }
`;

export default function Screen() {
  const navigate = useNavigate();
  const [mode, setMode] = React.useState("signin"); // signin | register
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [errors, setErrors] = React.useState({});
  const [formError, setFormError] = React.useState(null);
  const [status, setStatus] = React.useState("idle"); // idle | working | signed-in | registered

  const field = {
    border: HAIRLINE,
    borderRadius: brand.radius,
    height: 46,
    backgroundColor: "rgba(0,0,0,0.25)",
    color: brand.primaryColor,
  };
  const label = { color: brand.neutralColor, letterSpacing: "0.18em" };
  const errorField = { ...field, border: "1px solid " + brand.accentColor };

  const done = status === "signed-in" || status === "registered";

  React.useEffect(() => {
    if (status !== "working") return undefined;
    if (mode === "signin") {
      const timer = setTimeout(() => {
        const mail = email.trim().toLowerCase();
        if (MEMBER_EMAILS.indexOf(mail) !== -1 && password.length >= MIN_PASSWORD) {
          setStatus("signed-in");
        } else {
          setStatus("idle");
          setFormError("That email and password don't match an account. Check both and try again.");
        }
      }, 600);
      return () => clearTimeout(timer);
    }

    let cancelled = false;
    (async () => {
      const { data, error, response } = await api.POST("/auth/register", {
        body: {
          email: email.trim(),
          username: username.trim(),
          displayName: displayName.trim(),
          bio: bio.trim(),
          password,
        },
      });
      if (cancelled) return;
      if (error || !data) {
        const httpStatus = response ? response.status : null;
        if (httpStatus === 409) {
          const detail = (error && error.detail) || "";
          const next = {};
          if (detail.toLowerCase().indexOf("email") !== -1) next.email = detail;
          else if (detail.toLowerCase().indexOf("username") !== -1) next.username = detail;
          setErrors(next);
          setFormError(
            "We kept everything you typed. Change the highlighted details and send it again.",
          );
        } else if (httpStatus === 422) {
          const items = (error && error.detail) || [];
          const next = {};
          for (const item of items) {
            const key = item.loc[item.loc.length - 1];
            if (FIELD_KEYS.indexOf(key) !== -1) next[key] = item.msg;
          }
          setErrors(next);
          setFormError("We kept everything you typed. Fix the details below and send it again.");
        } else {
          setFormError("Something went wrong on our end. Try again.");
        }
        setStatus("idle");
        return;
      }
      setSessionToken(data.token);
      setStatus("registered");
    })();
    return () => {
      cancelled = true;
    };
  }, [status, mode, email, password, username, displayName, bio]);

  function validate() {
    const next = {};
    const mail = email.trim();
    if (!mail) next.email = "Enter the email you use for Murmur.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail))
      next.email = "That doesn't look like an email address.";
    if (!password) next.password = "Enter your password.";
    else if (mode === "register" && password.length < MIN_PASSWORD)
      next.password = "Use at least " + MIN_PASSWORD + " characters.";
    if (mode === "register") {
      if (!displayName.trim()) next.displayName = "Enter the name people will see on your posts.";
      const handle = username.trim();
      if (!handle) next.username = "Choose a username.";
      else if (!/^[a-z0-9_]+$/.test(handle))
        next.username = "Use lowercase letters, numbers or underscores only.";
      else if (handle.length < USERNAME_MIN || handle.length > USERNAME_MAX)
        next.username = "Usernames are " + USERNAME_MIN + " to " + USERNAME_MAX + " characters.";
      if (bio.length > BIO_MAX)
        next.bio =
          "Your bio is " + bio.length + " characters. Trim it to " + BIO_MAX + " or fewer.";
    }
    return next;
  }

  function onSubmit(e) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setFormError("We kept everything you typed. Fix the details below and send it again.");
      return;
    }
    setFormError(null);
    setStatus("working");
  }

  function switchMode() {
    setMode(mode === "signin" ? "register" : "signin");
    setErrors({});
    setFormError(null);
  }

  const working = status === "working";
  const screenLabel = mode === "signin" ? "Sign in" : "Create your account";

  function fieldError(key) {
    if (!errors[key]) return null;
    return (
      <p
        id={"vl-" + key + "-error"}
        className="flex items-start gap-2 text-xs leading-5"
        style={{ color: brand.primaryColor }}
      >
        <Icons.AlertCircle
          aria-hidden
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
          style={{ color: brand.accentColor }}
        />
        <span>{errors[key]}</span>
      </p>
    );
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-6"
      style={{
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
        "--vl-accent": brand.accentColor,
      }}
    >
      <style>{SHEET}</style>
      <main
        className="w-full max-w-md p-10"
        style={{
          backgroundColor: "rgba(255,255,255,0.04)",
          border: HAIRLINE,
          borderRadius: brand.radius,
        }}
      >
        <h1 className="text-3xl" style={{ fontFamily: brand.fontHeading }}>
          {PRODUCT}
        </h1>
        <div
          aria-hidden
          className="mt-3 h-px w-12"
          style={{ backgroundColor: brand.accentColor }}
        />
        <p className="mt-3 text-xs uppercase" style={label}>
          {screenLabel}
        </p>
        {done ? (
          <div>
            <p role="status" className="mt-8 text-xl" style={{ fontFamily: brand.fontHeading }}>
              {status === "signed-in"
                ? "Signed in. Your feed is waiting."
                : "Account created. You're posting as @" + username.trim().toLowerCase() + "."}
            </p>
            <p className="mt-3 text-sm leading-6" style={{ color: brand.neutralColor }}>
              {status === "signed-in"
                ? "We'll keep this session open on this device until you sign out."
                : "Follow a few people and your home feed fills up straight away."}
            </p>
            <button
              type="button"
              onClick={() => navigate("feed")}
              className="vl-focus mt-8 h-12 w-full text-xs font-bold uppercase tracking-[0.25em] transition-opacity hover:opacity-90"
              style={{
                backgroundColor: brand.accentColor,
                color: brand.backgroundColor,
                borderRadius: brand.radius,
              }}
            >
              Go to your feed
            </button>
          </div>
        ) : (
          <form className="mt-8 space-y-5" onSubmit={onSubmit} noValidate>
            {formError ? (
              <p
                role="alert"
                className="flex items-start gap-2 p-3 text-xs leading-5"
                style={{
                  backgroundColor: "rgba(0,0,0,0.25)",
                  border: HAIRLINE,
                  borderRadius: brand.radius,
                  color: brand.primaryColor,
                }}
              >
                <Icons.AlertCircle
                  aria-hidden
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: brand.accentColor }}
                />
                <span>{formError}</span>
              </p>
            ) : null}

            {mode === "register" ? (
              <div className="vl-reveal space-y-5">
                <div className="space-y-2">
                  <label htmlFor="vl-displayName" className="block text-xs uppercase" style={label}>
                    Display name
                  </label>
                  <input
                    id="vl-displayName"
                    type="text"
                    maxLength={40}
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    aria-invalid={errors.displayName ? "true" : undefined}
                    aria-describedby={errors.displayName ? "vl-displayName-error" : undefined}
                    className="vl-focus w-full px-3 text-sm outline-none"
                    style={errors.displayName ? errorField : field}
                  />
                  {fieldError("displayName")}
                </div>
                <div className="space-y-2">
                  <label htmlFor="vl-username" className="block text-xs uppercase" style={label}>
                    Username
                  </label>
                  <p
                    id="vl-username-help"
                    className="text-xs leading-5"
                    style={{ color: brand.neutralColor }}
                  >
                    Lowercase letters, numbers or underscores. People will find you at @
                    {username.trim().toLowerCase() || "yourname"}.
                  </p>
                  <input
                    id="vl-username"
                    type="text"
                    maxLength={USERNAME_MAX}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    aria-invalid={errors.username ? "true" : undefined}
                    aria-describedby={
                      errors.username ? "vl-username-help vl-username-error" : "vl-username-help"
                    }
                    className="vl-focus w-full px-3 text-sm outline-none"
                    style={errors.username ? errorField : field}
                  />
                  {fieldError("username")}
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <label htmlFor="vl-email" className="block text-xs uppercase" style={label}>
                Email
              </label>
              <input
                id="vl-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={errors.email ? "true" : undefined}
                aria-describedby={errors.email ? "vl-email-error" : undefined}
                className="vl-focus w-full px-3 text-sm outline-none"
                style={errors.email ? errorField : field}
              />
              {fieldError("email")}
            </div>

            <div className="space-y-2">
              <label htmlFor="vl-password" className="block text-xs uppercase" style={label}>
                Password
              </label>
              {mode === "register" ? (
                <p
                  id="vl-password-help"
                  className="text-xs leading-5"
                  style={{ color: brand.neutralColor }}
                >
                  At least {MIN_PASSWORD} characters. We store it only as a hash.
                </p>
              ) : null}
              <input
                id="vl-password"
                type="password"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={errors.password ? "true" : undefined}
                aria-describedby={
                  mode === "register"
                    ? errors.password
                      ? "vl-password-help vl-password-error"
                      : "vl-password-help"
                    : errors.password
                      ? "vl-password-error"
                      : undefined
                }
                className="vl-focus w-full px-3 text-sm outline-none"
                style={errors.password ? errorField : field}
              />
              {fieldError("password")}
            </div>

            {mode === "register" ? (
              <div className="vl-reveal space-y-2">
                <label htmlFor="vl-bio" className="block text-xs uppercase" style={label}>
                  Short bio
                </label>
                <p
                  id="vl-bio-help"
                  className="text-xs leading-5"
                  style={{ color: brand.neutralColor }}
                >
                  One or two lines about what you think out loud here. You can change it later.
                </p>
                <textarea
                  id="vl-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  aria-invalid={errors.bio ? "true" : undefined}
                  aria-describedby={
                    errors.bio
                      ? "vl-bio-help vl-bio-count vl-bio-error"
                      : "vl-bio-help vl-bio-count"
                  }
                  className="vl-focus w-full resize-none px-3 py-3 text-sm leading-6 outline-none"
                  style={{ ...(errors.bio ? errorField : field), height: "auto", minHeight: 88 }}
                />
                <p
                  id="vl-bio-count"
                  className="text-xs"
                  style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
                >
                  {bio.length} / {BIO_MAX} characters
                </p>
                {fieldError("bio")}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={working}
              aria-busy={working ? "true" : undefined}
              className="vl-focus h-12 w-full text-xs font-bold uppercase tracking-[0.25em] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                backgroundColor: brand.accentColor,
                color: brand.backgroundColor,
                borderRadius: brand.radius,
              }}
            >
              {working
                ? mode === "signin"
                  ? "Signing in"
                  : "Creating account"
                : mode === "signin"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>
        )}
        <p className="mt-8 text-xs uppercase" style={label}>
          {done ? (
            "Signed in on this device until you sign out"
          ) : mode === "signin" ? (
            <React.Fragment>
              No account?{" "}
              <button
                type="button"
                onClick={switchMode}
                className="vl-focus underline underline-offset-4"
                style={{ color: brand.accentColor }}
              >
                Create one
              </button>
            </React.Fragment>
          ) : (
            <React.Fragment>
              Already a member?{" "}
              <button
                type="button"
                onClick={switchMode}
                className="vl-focus underline underline-offset-4"
                style={{ color: brand.accentColor }}
              >
                Sign in
              </button>
            </React.Fragment>
          )}
        </p>
      </main>
    </div>
  );
}
