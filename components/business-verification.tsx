"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  FileCheck2,
  FileText,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { action, api, apiBase, session } from "@/lib/api";
import { useMarketplace } from "@/lib/store";
import { Button } from "./ui/button";
import { PageHeading } from "./page-heading";

const examples = [
  [
    "PAN card",
    "Business PAN, or the proprietor’s PAN for a sole proprietorship.",
  ],
  [
    "GST certificate",
    "Include your registration certificate if your business is GST-registered.",
  ],
  [
    "Business registration or licence",
    "Company registration certificate, business licence, or trade licence, as applicable.",
  ],
  [
    "Business address proof",
    "A utility bill, lease agreement, or other proof of your business address.",
  ],
  [
    "Photo ID, if requested",
    "Identification of the proprietor or authorised representative.",
  ],
];
const statusCopy: Record<string, string> = {
  "Not Submitted":
    "Upload your supporting documents, then send them to the Roxodeal team for review.",
  Submitted:
    "Your documents have been sent for review. You can follow the status here.",
  "Under Review":
    "The Roxodeal team is reviewing your documents. No further action is needed unless we request it.",
  "Additional Documents Required":
    "Please check the reviewer’s message below, upload the requested documents, and submit again.",
  Rejected:
    "Review the feedback below. You can add supporting documents and submit your business again.",
  Approved:
    "Your business has been verified. Your supplier profile now shows a verified badge.",
};

export function KycWorkspace() {
  const { state, refresh } = useMarketplace();
  const seller = state.sellers[0];
  const currentStatus = seller?.kyc || "Not Submitted";
  const reviewing = ["Submitted", "Under Review"].includes(currentStatus);
  const approved = currentStatus === "Approved";
  const locked = reviewing || approved;
  const ownerId = session()?.user.id;
  const documents = state.documents.filter(
    (d) => d.purpose === "KYC" && d.ownerId === ownerId,
  );
  const [selected, setSelected] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "error" | "success";
    area?: "upload" | "submit";
    message: string;
  } | null>(null);
  const [sent, setSent] = useState(false);
  const [uploaded, setUploaded] = useState<
    Array<{ id: string; filename: string; ownerId: string; purpose: string }>
  >([]);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (reviewing || approved) setSent(false);
  }, [reviewing, approved]);
  const allDocuments = [
    ...documents,
    ...uploaded.filter(
      (d) => !documents.some((existing) => existing.id === d.id),
    ),
  ];
  const busy = uploading || submitting;
  const submitDisabled =
    busy || locked || sent || !allDocuments.length || selected.length > 0;

  async function upload() {
    setUploading(true);
    setFeedback(null);
    const remaining = [...selected];
    let count = 0;
    try {
      for (const file of selected) {
        const body = new FormData();
        body.append("file", file);
        body.append("purpose", "KYC");
        const doc = await api<{ id: string; filename: string }>(
          "/files/private",
          { method: "POST", body },
        );
        setUploaded((previous) => [
          ...previous,
          { ...doc, ownerId: ownerId!, purpose: "KYC" },
        ]);
        remaining.shift();
        count++;
      }
      await refresh();
      setFeedback({
        kind: "success",
        area: "upload",
        message: `${count} document${count === 1 ? "" : "s"} uploaded. Check your files below, then submit for review.`,
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        area: "upload",
        message: `${count ? `${count} file(s) uploaded. ` : ""}${(error as Error).message} You can retry the remaining files.`,
      });
    } finally {
      setSelected(remaining);
      if (fileInput.current) fileInput.current.value = "";
      setUploading(false);
    }
  }

  async function submit() {
    setSubmitting(true);
    setFeedback(null);
    try {
      await action("KYC_SUBMIT", undefined, {});
      setSent(true);
      setFeedback({
        kind: "success",
        message:
          "Your business verification has been submitted successfully. The Roxodeal team will review your documents. You can check the status on this page.",
      });
      await refresh();
    } catch (error) {
      setFeedback({ kind: "error", message: (error as Error).message });
    } finally {
      setSubmitting(false);
    }
  }

  async function download(id: string, filename: string) {
    try {
      const response = await fetch(
        apiBase + "/files/private/" + encodeURIComponent(id),
        { headers: { Authorization: "Bearer " + session()?.accessToken } },
      );
      if (!response.ok)
        throw new Error(
          "We couldn’t download this document. Please try again.",
        );
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setFeedback({
        kind: "error",
        area: "upload",
        message: (error as Error).message,
      });
    }
  }

  return (
    <div className="kyc-page">
      <PageHeading
        title="Business verification"
        description="Help buyers trust your business. Upload your documents and send them to Roxodeal for manual review."
      />
      <section
        className={`ms-card kyc-status ${approved ? "kyc-approved" : ""}`}
        aria-label="Verification status"
      >
        <ShieldCheck size={26} aria-hidden="true" />
        <div>
          <span className="kyc-eyebrow">YOUR VERIFICATION STATUS</span>
          <h2>{sent && !locked ? "Submitted" : currentStatus}</h2>
          <p>
            {sent && !locked ? statusCopy.Submitted : statusCopy[currentStatus]}
          </p>
        </div>
      </section>
      {seller?.kycNote && (
        <div className="kyc-review-note">
          <strong>Message from the reviewer</strong>
          <p>{seller.kycNote}</p>
        </div>
      )}
      <div className="kyc-layout">
        <section className="ms-card kyc-guide">
          <div className="kyc-step-heading">
            <span>1</span>
            <h2>Prepare your documents</h2>
          </div>
          <p>
            Start with at least one document that identifies your business. Add
            the other proofs that apply to you.
          </p>
          <ul>
            {examples.map(([title, description]) => (
              <li key={title}>
                <FileCheck2 size={20} aria-hidden="true" />
                <div>
                  <strong>{title}</strong>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="kyc-tip">
            <strong>Before you upload</strong>
            <p>
              Use clear, readable copies with all pages and corners visible.
              Business details should match your supplier profile.
            </p>
          </div>
          <p className="kyc-privacy">
            <LockKeyhole size={16} aria-hidden="true" /> These documents are
            accessible only to you and authorised Roxodeal administrators. They
            do not appear on your public profile.
          </p>
        </section>
        <div className="kyc-workflow">
          <section className="ms-card">
            <div className="kyc-step-heading">
              <span>2</span>
              <h2>Upload business documents</h2>
            </div>
            <p>
              PDF, JPG, PNG or WebP. Up to 10 MB per file. You can select more
              than one document.
            </p>
            {!locked && !sent && (
              <div className="kyc-upload-area">
                <Upload size={26} aria-hidden="true" />
                <label className="ms-field" htmlFor="kyc-files">
                  Choose verification documents
                  <input
                    ref={fileInput}
                    id="kyc-files"
                    type="file"
                    multiple
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    disabled={busy}
                    onChange={(event) => {
                      const files = Array.from(event.target.files || []);
                      setFeedback(null);
                      const invalid = files.find(
                        (file) =>
                          file.size > 10 * 1024 * 1024 ||
                          ![
                            "application/pdf",
                            "image/jpeg",
                            "image/png",
                            "image/webp",
                          ].includes(file.type),
                      );
                      if (invalid) {
                        setFeedback({
                          kind: "error",
                          area: "upload",
                          message: `${invalid.name}: choose a PDF, JPG, PNG or WebP file no larger than 10 MB.`,
                        });
                        event.target.value = "";
                        setSelected([]);
                        return;
                      }
                      setSelected(files);
                    }}
                  />
                </label>
                {selected.length > 0 && (
                  <ul className="kyc-file-queue">
                    {selected.map((file, index) => (
                      <li key={index}>
                        <span>
                          {file.name}{" "}
                          <small>
                            ({(file.size / 1024 / 1024).toFixed(2)} MB)
                          </small>
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Remove ${file.name} from selection`}
                          onClick={() =>
                            setSelected((files) =>
                              files.filter((_, i) => i !== index),
                            )
                          }
                        >
                          <X size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <Button
                  type="button"
                  variant="outline"
                  disabled={!selected.length || busy}
                  onClick={upload}
                >
                  {uploading ? (
                    <>
                      <LoaderCircle size={16} className="kyc-spinner" />{" "}
                      Uploading documents…
                    </>
                  ) : (
                    <>
                      <Upload size={16} /> Upload selected files
                    </>
                  )}
                </Button>
              </div>
            )}
            <h3 className="kyc-file-title">
              Uploaded documents ({allDocuments.length})
            </h3>
            {allDocuments.length ? (
              <ul className="kyc-uploaded-files">
                {allDocuments.map((doc) => (
                  <li key={doc.id}>
                    <FileText size={20} aria-hidden="true" />
                    <div>
                      <strong>{doc.filename}</strong>
                      <small>
                        <CheckCircle2 size={13} /> Uploaded securely
                      </small>
                    </div>
                    <button
                      type="button"
                      onClick={() => download(doc.id, doc.filename)}
                    >
                      Download
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="kyc-empty">
                No verification documents uploaded yet.
              </p>
            )}
            {feedback?.area === "upload" && (
              <div
                className={`kyc-feedback kyc-feedback-${feedback.kind}`}
                role={feedback.kind === "error" ? "alert" : "status"}
              >
                {feedback.message}
              </div>
            )}
          </section>
          <section className="ms-card kyc-submit-card">
            <div className="kyc-step-heading">
              <span>3</span>
              <h2>Send for review</h2>
            </div>
            <p>
              {approved
                ? "Your business is verified. No submission is needed."
                : reviewing || sent
                  ? "Your submission is with the review team. If more documents are needed, we’ll show the request here."
                  : "Uploading saves your files. Submit them below to start the business verification review."}
            </p>
            {!locked && !sent && (
              <>
                <Button
                  type="button"
                  disabled={submitDisabled}
                  onClick={submit}
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={16} className="kyc-spinner" />{" "}
                      Submitting…
                    </>
                  ) : (
                    "Submit business for review"
                  )}
                </Button>
                <p className="kyc-submit-help">
                  {selected.length
                    ? "Upload your selected files before submitting."
                    : !allDocuments.length
                      ? "Upload at least one business document to enable submission."
                      : "Ready to submit. The review team may request additional documents."}
                </p>
              </>
            )}
            {feedback && feedback.area !== "upload" && (
              <div
                className={`kyc-feedback kyc-feedback-${feedback.kind}`}
                role={feedback.kind === "error" ? "alert" : "status"}
              >
                {feedback.message}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
