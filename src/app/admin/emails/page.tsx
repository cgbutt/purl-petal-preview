"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Mail, RefreshCw, Eye, FileText, RotateCcw, AlertTriangle, CheckCircle2 } from "lucide-react";

interface EmailLogRecord {
  id: string;
  recipient: string;
  recipientRole: string;
  subject: string;
  template: string;
  htmlContent: string;
  orderId?: string | null;
  status: string;
  provider: string;
  attempts: number;
  maxAttempts: number;
  lastError?: string | null;
  providerMessageId?: string | null;
  sentAt: string;
}

export default function AdminEmailsPage() {
  const [emails, setEmails] = useState<EmailLogRecord[]>([]);
  const [provider, setProvider] = useState("unconfigured");
  const [sellerEmail, setSellerEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [retryingAll, setRetryingAll] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<EmailLogRecord | null>(null);
  const [activeTab, setActiveTab] = useState<"preview" | "html">("preview");
  const [banner, setBanner] = useState("");

  const fetchEmails = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/emails");
      const data = await res.json();
      if (data.success) {
        setEmails(data.emails);
        setProvider(data.provider || "unconfigured");
        setSellerEmail(data.sellerEmail || null);
        if (data.emails.length > 0) {
          setSelectedEmail((prev) =>
            prev ? data.emails.find((m: EmailLogRecord) => m.id === prev.id) || data.emails[0] : data.emails[0]
          );
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmails();
  }, []);

  const handleResend = async (emailId: string) => {
    setResendingId(emailId);
    setBanner("");
    try {
      const res = await fetch("/api/admin/emails/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailId }),
      });
      const data = await res.json();
      setBanner(
        data.success
          ? `Email delivered via ${data.result?.provider}.`
          : `Delivery failed: ${data.result?.lastError || data.error}`
      );
      await fetchEmails();
    } finally {
      setResendingId(null);
    }
  };

  const handleRetryAllFailed = async () => {
    setRetryingAll(true);
    setBanner("");
    try {
      const res = await fetch("/api/admin/emails/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ retryAllFailed: true }),
      });
      const data = await res.json();
      setBanner(`Retried ${data.count || 0} failed email(s).`);
      await fetchEmails();
    } finally {
      setRetryingAll(false);
    }
  };

  const failedCount = emails.filter((e) => e.status === "FAILED").length;

  return (
    <AdminLayout>
      <div className="space-y-6 font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-brand-border">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
              Buyer &amp; Seller Notifications
            </span>
            <h1 className="font-serif text-3xl text-charcoal mt-1">Email Delivery Ledger</h1>
            <p className="text-xs text-charcoal-muted font-light mt-0.5">
              Active transport: <strong className="uppercase">{provider}</strong> &bull; Seller inbox:{" "}
              <strong>{sellerEmail || "Not configured (set in Settings)"}</strong>
            </p>
          </div>

          <div className="flex items-center space-x-2">
            {failedCount > 0 && (
              <button
                type="button"
                disabled={retryingAll}
                onClick={handleRetryAllFailed}
                className="px-3.5 py-2 bg-brand-red hover:bg-brand-red-hover text-cream text-xs rounded-md flex items-center space-x-1.5 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry Failed ({failedCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={fetchEmails}
              disabled={loading}
              className="p-2 border border-brand-border rounded-md hover:bg-brand-neutral text-charcoal transition-colors"
              title="Refresh logs"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {provider === "unconfigured" && (
          <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-lg text-amber-900 text-xs flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              No external email transport is configured yet (<code>RESEND_API_KEY</code> or SMTP). Paid orders still save safely in the database and can be resent once configured.
            </span>
          </div>
        )}

        {banner && (
          <div className="p-3 bg-brand-neutral border border-brand-border rounded-lg text-xs text-charcoal flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-brand-red shrink-0" />
            <span>{banner}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[580px]">
          <div className="lg:col-span-5 bg-white rounded-xl border border-brand-border overflow-hidden flex flex-col">
            <div className="p-4 border-b border-brand-border bg-brand-neutral/40">
              <span className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                Notification History ({emails.length})
              </span>
            </div>

            <div className="divide-y divide-brand-border-subtle overflow-y-auto max-h-[650px] flex-1">
              {emails.length === 0 ? (
                <div className="p-8 text-center text-xs text-charcoal-muted">
                  No email dispatches recorded yet.
                </div>
              ) : (
                emails.map((mail) => {
                  const isSelected = selectedEmail?.id === mail.id;
                  return (
                    <div
                      key={mail.id}
                      onClick={() => setSelectedEmail(mail)}
                      className={`p-4 cursor-pointer transition-colors text-xs ${
                        isSelected ? "bg-brand-neutral/80 border-l-4 border-brand-red" : "hover:bg-brand-neutral/30"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1 gap-2">
                        <span className="font-semibold text-charcoal truncate">{mail.recipient}</span>
                        <span
                          className={`px-1.5 py-0.5 text-[9px] uppercase rounded font-semibold shrink-0 ${
                            mail.status === "SENT"
                              ? "bg-emerald-100 text-emerald-800"
                              : mail.status === "FAILED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {mail.status}
                        </span>
                      </div>
                      <p className="font-serif text-charcoal font-medium line-clamp-1">{mail.subject}</p>
                      <div className="flex items-center justify-between mt-1.5 text-[10px] text-charcoal-muted">
                        <span>
                          {mail.recipientRole} &bull; {mail.template} &bull; Attempts: {mail.attempts}
                        </span>
                        <span>{new Date(mail.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                      {mail.lastError && (
                        <p className="text-[10px] text-rose-700 mt-1 line-clamp-1">{mail.lastError}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-brand-border overflow-hidden flex flex-col">
            {selectedEmail ? (
              <>
                <div className="p-6 border-b border-brand-border space-y-3 bg-brand-neutral/20">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-serif text-lg text-charcoal">{selectedEmail.subject}</h2>
                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        disabled={resendingId === selectedEmail.id}
                        onClick={() => handleResend(selectedEmail.id)}
                        className="px-3 py-1 bg-charcoal hover:bg-brand-red text-cream text-xs rounded flex items-center space-x-1 disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{resendingId === selectedEmail.id ? "Sending..." : "Resend"}</span>
                      </button>

                      <div className="flex items-center space-x-1 border border-brand-border rounded p-0.5 bg-white text-xs">
                        <button
                          type="button"
                          onClick={() => setActiveTab("preview")}
                          className={`px-2 py-1 rounded flex items-center space-x-1 ${
                            activeTab === "preview" ? "bg-charcoal text-cream font-medium" : "text-charcoal-muted"
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("html")}
                          className={`px-2 py-1 rounded flex items-center space-x-1 ${
                            activeTab === "html" ? "bg-charcoal text-cream font-medium" : "text-charcoal-muted"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>HTML</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-charcoal-muted space-y-0.5">
                    <p>
                      <strong className="text-charcoal font-medium">To:</strong> {selectedEmail.recipient} (
                      {selectedEmail.recipientRole})
                    </p>
                    <p>
                      <strong className="text-charcoal font-medium">Status:</strong> {selectedEmail.status} via{" "}
                      {selectedEmail.provider} &bull; Attempts: {selectedEmail.attempts}
                      {selectedEmail.providerMessageId ? ` • ID: ${selectedEmail.providerMessageId}` : ""}
                    </p>
                    {selectedEmail.lastError && (
                      <p className="text-rose-700">
                        <strong>Error:</strong> {selectedEmail.lastError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex-1 p-6 overflow-y-auto bg-brand-neutral/10">
                  {activeTab === "preview" ? (
                    <div
                      className="bg-white rounded-lg shadow-sm p-4 overflow-x-auto"
                      dangerouslySetInnerHTML={{ __html: selectedEmail.htmlContent }}
                    />
                  ) : (
                    <pre className="text-[11px] font-mono bg-charcoal text-cream p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
                      {selectedEmail.htmlContent}
                    </pre>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-charcoal-muted">
                <Mail className="w-10 h-10 text-charcoal-light mb-3" />
                <p className="font-serif text-lg text-charcoal">Select a notification record</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
