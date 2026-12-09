// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { api } from "@/api/client";

const { Button, Empty } = UI;

const { AlertCircle } = Icons;

// Moderation queue (US-020): reported posts with their content, reporter and reason
// (AC-047). Open to an admin or moderator only -- GET /moderation/reports itself
// refuses a regular member with a 403, and that is the message shown here (AC-048,
// NFR-006).

function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Screen() {
  const text = brand.primaryColor;
  const muted = brand.neutralColor;
  const accent = brand.accentColor;
  const hair = "rgba(233, 237, 233, 0.12)";
  const surface = "rgba(233, 237, 229, 0.04)";

  const [status, setStatus] = React.useState("loading");
  const [reports, setReports] = React.useState([]);
  const [failure, setFailure] = React.useState("");
  const [removingId, setRemovingId] = React.useState("");
  const [removeErrors, setRemoveErrors] = React.useState({});

  async function load() {
    setStatus("loading");
    const { data, error } = await api.GET("/moderation/reports");
    if (error || !data) {
      if (error && error.detail === "Only admins and moderators may access the moderation queue.") {
        setStatus("forbidden");
        setFailure(error.detail);
        return;
      }
      setStatus("error");
      setFailure((error && error.detail) || "The moderation queue did not load.");
      return;
    }
    setReports(data.reports);
    setStatus("ready");
  }

  React.useEffect(() => {
    load();
  }, []);

  async function removePost(report) {
    setRemovingId(report.id);
    setRemoveErrors((prev) => ({ ...prev, [report.id]: "" }));
    const { error } = await api.POST("/moderation/posts/{post_id}/remove", {
      params: { path: { post_id: report.postId } },
    });
    setRemovingId("");
    if (error) {
      setRemoveErrors((prev) => ({
        ...prev,
        [report.id]: error.detail || "The post could not be removed.",
      }));
      return;
    }
    setReports((prev) => prev.filter((r) => r.id !== report.id));
  }

  return (
    <div
      className="min-h-full px-6 py-8"
      style={{ fontFamily: brand.fontBody, color: text, backgroundColor: brand.backgroundColor }}
    >
      <div className="mx-auto max-w-3xl">
        <header>
          <h1 className="text-[32px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
            Moderation queue
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6" style={{ color: muted }}>
            Reported posts with the reported content, who reported it and any reason given.
          </p>
        </header>

        <section className="mt-8">
          {status === "loading" ? (
            <p aria-busy="true" className="text-sm" style={{ color: muted }}>
              Loading the moderation queue.
            </p>
          ) : status === "forbidden" ? (
            <div
              className="rounded-[6px] border p-6"
              style={{ borderColor: hair, backgroundColor: surface }}
            >
              <h2
                className="flex items-center gap-2 text-lg"
                style={{ fontFamily: brand.fontHeading }}
              >
                <AlertCircle size={16} aria-hidden="true" style={{ color: accent }} /> Moderators
                only
              </h2>
              <p className="mt-2 max-w-[60ch] text-sm leading-6" style={{ color: muted }}>
                {failure}
              </p>
            </div>
          ) : status === "error" ? (
            <div
              className="rounded-[6px] border p-6"
              style={{ borderColor: hair, backgroundColor: surface }}
            >
              <h2
                className="flex items-center gap-2 text-lg"
                style={{ fontFamily: brand.fontHeading }}
              >
                <AlertCircle size={16} aria-hidden="true" style={{ color: accent }} /> The
                moderation queue did not load
              </h2>
              <p className="mt-2 max-w-[60ch] text-sm leading-6" style={{ color: muted }}>
                {failure}
              </p>
              <Button
                className="mt-5 min-h-11"
                onClick={load}
                style={{
                  backgroundColor: accent,
                  color: brand.backgroundColor,
                  borderRadius: brand.radius,
                }}
              >
                Try again
              </Button>
            </div>
          ) : reports.length === 0 ? (
            <Empty title="The queue is clear" description="No reports have been recorded yet." />
          ) : (
            <ul className="list-none">
              {reports.map((r) => (
                <li key={r.id} className="border-t py-5" style={{ borderColor: hair }}>
                  <p className="text-[15px] leading-7">{r.postContent}</p>
                  <p
                    className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                    style={{ color: muted }}
                  >
                    <span>Reported by {r.reporterUsername}</span>
                    <span aria-hidden="true">/</span>
                    <span>{r.reason ? r.reason : "No reason given"}</span>
                    <span aria-hidden="true">/</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      {formatTime(r.createdAt)}
                    </span>
                  </p>
                  <Button
                    className="mt-4 min-h-11"
                    onClick={() => removePost(r)}
                    disabled={removingId === r.id}
                    style={{
                      backgroundColor: accent,
                      color: brand.backgroundColor,
                      borderRadius: brand.radius,
                    }}
                  >
                    {removingId === r.id ? "Removing..." : "Remove post"}
                  </Button>
                  {removeErrors[r.id] ? (
                    <p className="mt-2 text-sm" style={{ color: accent }}>
                      {removeErrors[r.id]}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
