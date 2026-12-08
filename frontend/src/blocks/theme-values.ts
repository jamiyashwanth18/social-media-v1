import type { SlotTheme } from "./types";

export const slotTheme: SlotTheme = {
  AuthForm: {
    error: "text-xs text-red-600",
    field: "flex flex-col gap-2",
    form: "w-full max-w-sm flex flex-col gap-5 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[var(--brand-radius)] p-8",
    input:
      "h-11 w-full px-3 rounded-[var(--brand-radius)] bg-[var(--brand-bg)] border border-[var(--brand-border)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:border-[var(--brand-accent)] transition-colors",
    label: "text-[11px] uppercase tracking-[0.12em] text-[var(--brand-fg-muted)]",
    link: "text-sm text-[var(--brand-accent)] underline underline-offset-4 hover:text-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] rounded-[var(--brand-radius)] transition-colors",
    notice: "text-xs text-[var(--brand-fg-muted)] text-center max-w-sm",
    root: "min-h-screen flex flex-col items-center justify-center gap-6 bg-[var(--brand-bg)] px-6 py-16 font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    sso: "w-full max-w-sm flex flex-col gap-3 pt-2 border-t border-[var(--brand-border)]",
    ssoButton:
      "h-11 w-full rounded-[var(--brand-radius)] bg-[var(--brand-surface)] border border-[var(--brand-border)] text-sm text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] transition-colors",
    submit:
      "h-11 w-full rounded-[var(--brand-radius)] bg-[var(--brand-accent)] text-[var(--brand-bg)] text-sm font-medium tracking-wide hover:bg-[var(--brand-hover)] hover:text-[var(--brand-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)] transition-colors",
    title:
      "text-3xl text-[var(--brand-primary)] font-[family-name:var(--brand-font-heading)] tracking-tight text-center",
  },
  DataForm: {
    actions: "flex items-center justify-end gap-3 pt-4 border-t border-[var(--brand-border)]",
    checkbox:
      "h-4 w-4 rounded-[var(--brand-radius)] bg-[var(--brand-bg)] border border-[var(--brand-border)] accent-[var(--brand-accent)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] transition-colors",
    error: "text-xs text-red-600",
    field: "flex flex-col gap-2",
    input:
      "h-11 w-full px-3 rounded-[var(--brand-radius)] bg-[var(--brand-bg)] border border-[var(--brand-border)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:border-[var(--brand-accent)] transition-colors",
    label: "text-[11px] uppercase tracking-[0.12em] text-[var(--brand-fg-muted)]",
    notice: "text-xs text-[var(--brand-fg-muted)]",
    root: "w-full max-w-2xl mx-auto flex flex-col gap-6 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[var(--brand-radius)] p-8 font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    select:
      "h-11 w-full px-3 rounded-[var(--brand-radius)] bg-[var(--brand-bg)] border border-[var(--brand-border)] text-sm text-[var(--brand-fg)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] transition-colors",
    submit:
      "h-11 px-6 rounded-[var(--brand-radius)] bg-[var(--brand-accent)] text-[var(--brand-bg)] text-sm font-medium tracking-wide hover:bg-[var(--brand-hover)] hover:text-[var(--brand-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)] transition-colors",
    textarea:
      "min-h-28 w-full px-3 py-2 rounded-[var(--brand-radius)] bg-[var(--brand-bg)] border border-[var(--brand-border)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] transition-colors",
  },
  DataList: {
    action:
      "h-9 px-3 rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] text-sm text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] transition-colors",
    badge:
      "inline-flex items-center px-2 py-0.5 rounded-[var(--brand-radius)] border border-[var(--brand-border)] text-[11px] uppercase tracking-[0.12em] text-[var(--brand-accent)] bg-[var(--brand-bg)]",
    empty: "px-6 py-16 text-center text-sm text-[var(--brand-fg-muted)]",
    error: "px-6 py-10 text-center text-sm text-red-600",
    image:
      "h-12 w-12 shrink-0 rounded-[var(--brand-radius)] object-cover border border-[var(--brand-border)] bg-[var(--brand-bg)]",
    item: "flex items-center gap-4 px-6 py-4 hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] transition-colors cursor-pointer",
    itemMeta: "ml-auto text-xs uppercase tracking-[0.12em] text-[var(--brand-fg-muted)]",
    itemSubtitle: "text-sm text-[var(--brand-fg-muted)]",
    itemTitle: "text-base text-[var(--brand-primary)] font-[family-name:var(--brand-font-heading)]",
    list: "flex flex-col divide-y divide-[var(--brand-border)] bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[var(--brand-radius)] overflow-hidden",
    root: "w-full flex flex-col gap-4 bg-[var(--brand-bg)] p-6 font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    search:
      "h-10 w-full max-w-sm px-3 rounded-[var(--brand-radius)] bg-[var(--brand-surface)] border border-[var(--brand-border)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] transition-colors",
    skeleton: "h-16 w-full rounded-[var(--brand-radius)] bg-[var(--brand-hover)] animate-pulse",
  },
  DataTable: {
    cell: "px-6 py-4 align-middle text-[var(--brand-fg)]",
    empty: "px-6 py-16 text-center text-sm text-[var(--brand-fg-muted)]",
    error: "px-6 py-10 text-center text-sm text-red-600",
    filter:
      "h-10 px-3 rounded-[var(--brand-radius)] bg-[var(--brand-bg)] border border-[var(--brand-border)] text-sm text-[var(--brand-fg)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] transition-colors",
    head: "bg-[var(--brand-bg)] border-b border-[var(--brand-border)]",
    headCell:
      "px-6 py-3 text-left text-[11px] uppercase tracking-[0.12em] font-medium text-[var(--brand-fg-muted)]",
    pageButton:
      "h-9 min-w-9 px-3 rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] text-sm text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] disabled:opacity-40 transition-colors",
    pagination:
      "flex items-center justify-between gap-3 px-6 py-4 border-t border-[var(--brand-border)] text-sm text-[var(--brand-fg-muted)]",
    root: "w-full bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[var(--brand-radius)] overflow-hidden font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    row: "border-b border-[var(--brand-border)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] transition-colors cursor-pointer",
    search:
      "h-10 w-64 px-3 rounded-[var(--brand-radius)] bg-[var(--brand-bg)] border border-[var(--brand-border)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:border-[var(--brand-accent)] transition-colors",
    skeleton: "h-4 w-full my-2 rounded-[var(--brand-radius)] bg-[var(--brand-hover)] animate-pulse",
    table: "w-full border-collapse text-sm",
    toolbar:
      "flex flex-wrap items-center gap-3 px-6 py-4 border-b border-[var(--brand-border)] bg-[var(--brand-surface)]",
  },
};
