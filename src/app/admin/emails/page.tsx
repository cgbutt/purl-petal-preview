"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, RefreshCw, Send, Eye, FileText, Check, ArrowLeft } from "lucide-react";

interface LocalEmailRecord {
  id: string;
  recipient: string;
  subject: string;
  template: string;
  htmlContent: string;
  orderId?: string | null;
  sentAt: string;
}

export default function AdminEmailsPage() {
  const [emails, setEmails] = useState<LocalEmailRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmail, setSelectedEmail] = useState<LocalEmailRecord | null>(null);
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<"preview" | "html">("preview");

  const fetchEmails = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/emails");
      const data = await res.json();
      if (data.success) {
        setEmails(data.emails);
        if (data.emails.length > 0 && !selectedEmail) {
          setSelectedEmail(data.emails[0]);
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

  const handleGenerateSample = async (template: string) => {
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/emails/generate-sample", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template }),
      });
      if (res.ok) {
        await fetchEmails();
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-brand-border">
          <div>
            <Link
              href="/admin"
              className="text-xs uppercase tracking-wider text-charcoal-muted hover:text-brand-red flex items-center space-x-1 mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Admin Dashboard</span>
            </Link>
            <h1 className="font-serif text-2xl sm:text-3xl text-charcoal">
              Local Transactional Email Sandbox
            </h1>
            <p className="text-xs text-charcoal-muted font-light mt-0.5">
              100% locally simulated email dispatches stored in SQLite. No external SMTP credentials or subscriptions required.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={fetchEmails}
              disabled={loading}
              className="p-2 border border-brand-border rounded-md hover:bg-brand-neutral text-charcoal transition-colors"
              title="Refresh inbox"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Generate Sample Template Controls */}
        <div className="p-4 bg-white rounded-xl border border-brand-border flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium text-charcoal">Simulate Sending Branded Email:</span>
          <div className="flex flex-wrap gap-2">
            {[
              { label: "Order Confirmation", t: "ORDER_CONFIRMATION" },
              { label: "Payment Confirmed", t: "PAYMENT_CONFIRMATION" },
              { label: "Shipping Dispatched", t: "SHIPPING_CONFIRMATION" },
              { label: "Delivery Success", t: "DELIVERY_CONFIRMATION" },
              { label: "Refund Receipt", t: "REFUND_CONFIRMATION" },
            ].map((tmpl) => (
              <button
                key={tmpl.t}
                type="button"
                disabled={generating}
                onClick={() => handleGenerateSample(tmpl.t)}
                className="px-3 py-1.5 bg-brand-neutral hover:bg-brand-border text-charcoal font-sans rounded-md transition-colors disabled:opacity-50"
              >
                + {tmpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Master / Detail Split Viewer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]">
          {/* Left: Email List */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-brand-border overflow-hidden flex flex-col">
            <div className="p-4 border-b border-brand-border flex items-center justify-between bg-brand-neutral/40">
              <span className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                Generated Dispatches ({emails.length})
              </span>
            </div>

            <div className="divide-y divide-brand-border-subtle overflow-y-auto max-h-[680px] flex-1">
              {emails.length === 0 ? (
                <div className="p-8 text-center text-xs text-charcoal-muted">
                  No local emails generated yet. Complete a test checkout or click a sample button above.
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
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-charcoal truncate max-w-[180px]">
                          {mail.recipient}
                        </span>
                        <span className="text-[10px] text-charcoal-light">
                          {new Date(mail.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="font-serif text-charcoal font-medium line-clamp-1">{mail.subject}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 text-[9px] uppercase tracking-wider bg-brand-neutral rounded text-charcoal-muted">
                        {mail.template}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Email Render Preview */}
          <div className="lg:col-span-8 bg-white rounded-xl border border-brand-border overflow-hidden flex flex-col">
            {selectedEmail ? (
              <>
                {/* Meta details */}
                <div className="p-6 border-b border-brand-border space-y-3 bg-brand-neutral/20">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg text-charcoal">{selectedEmail.subject}</h2>
                    {/* View mode toggle */}
                    <div className="flex items-center space-x-1 border border-brand-border rounded p-0.5 bg-white text-xs">
                      <button
                        type="button"
                        onClick={() => setActiveTab("preview")}
                        className={`px-2.5 py-1 rounded flex items-center space-x-1 ${
                          activeTab === "preview" ? "bg-charcoal text-cream font-medium" : "text-charcoal-muted"
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Rendered</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("html")}
                        className={`px-2.5 py-1 rounded flex items-center space-x-1 ${
                          activeTab === "html" ? "bg-charcoal text-cream font-medium" : "text-charcoal-muted"
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Source</span>
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-charcoal-muted space-y-0.5">
                    <p>
                      <strong className="text-charcoal font-medium">To:</strong> {selectedEmail.recipient}
                    </p>
                    <p>
                      <strong className="text-charcoal font-medium">Delivered:</strong>{" "}
                      {new Date(selectedEmail.sentAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Email content container */}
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
                <p className="font-serif text-lg text-charcoal">Select an email to inspect</p>
                <p className="text-xs max-w-sm mt-1">
                  Click on any message from the left to view the responsive HTML template.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

