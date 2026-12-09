"use client";

import { useState } from "react";
import { Mail, Phone, MapPin, Send, CheckCircle2 } from "lucide-react";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "Bespoke Custom Inquiry",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-cream pt-[96px] sm:pt-[120px] pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="text-center max-w-xl mx-auto space-y-3">
          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            Concierge &amp; Studio
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl text-charcoal">Get in Touch</h1>
          <p className="text-xs sm:text-sm text-charcoal-muted font-sans font-light leading-relaxed">
            Have a custom color palette in mind for a wedding, milestone anniversary, or corporate gifting? We welcome your thoughts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 bg-white p-8 sm:p-12 rounded-2xl border border-brand-border shadow-sm">
          {/* Left Studio Info */}
          <div className="md:col-span-5 space-y-6 text-xs font-sans border-b md:border-b-0 md:border-r border-brand-border pb-8 md:pb-0 md:pr-8">
            <h3 className="font-serif text-xl text-charcoal">The Atelier</h3>
            <p className="text-charcoal-muted leading-relaxed font-light">
              We respond to inquiries within 24 business hours. Every custom order is scheduled with care.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start space-x-3">
                <Mail className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-charcoal block">Email Concierge</span>
                  <span className="text-charcoal-muted">concierge@purlandpetal.com</span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Phone className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-charcoal block">WhatsApp Studio</span>
                  <span className="text-charcoal-muted">+91 98765 43210</span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <MapPin className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-charcoal block">Location</span>
                  <span className="text-charcoal-muted">Bengaluru &amp; Pan-India Dispatch</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Inquiry Form */}
          <div className="md:col-span-7">
            {submitted ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-10">
                <CheckCircle2 className="w-10 h-10 text-green-700" />
                <h3 className="font-serif text-2xl text-charcoal">Message Received</h3>
                <p className="text-xs text-charcoal-muted max-w-sm">
                  Thank you for reaching out. A studio artisan will review your note and respond promptly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
                <div>
                  <label className="block text-charcoal font-medium mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    placeholder="e.g. Diya Sen"
                  />
                </div>

                <div>
                  <label className="block text-charcoal font-medium mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    placeholder="diya@example.com"
                  />
                </div>

                <div>
                  <label className="block text-charcoal font-medium mb-1">Inquiry Type</label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                  >
                    <option value="Bespoke Custom Inquiry">Bespoke Custom Color Palette</option>
                    <option value="Wedding / Bulk Gifting">Wedding / Bulk Milestone Gifting</option>
                    <option value="Order Status Question">Existing Order Question</option>
                    <option value="Other">General Question</option>
                  </select>
                </div>

                <div>
                  <label className="block text-charcoal font-medium mb-1">Your Message *</label>
                  <textarea
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Tell us about the colors, quantities, or timeline you have in mind..."
                    className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal resize-none font-serif text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors"
                >
                  Send Inquiry &rarr;
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

