import { api } from "../../../../shared/api/client.js";
import React, { useState } from "react";
import { ArrowUpRight, Mail, Send, ShieldCheck, Zap, Target } from "lucide-react";
import { useContent, useSite } from "../../content/ContentProvider.jsx";
import Turnstile from "../../../../shared/components/Turnstile.jsx";
import { socialLinks } from "../../lib/social-links.js";

export default function ConnectPage() {
  const content = useContent("connect-page");
  const site = useSite();
  const [token, setToken] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [reset, setReset] = useState(0);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true);
    setStatus("");
    try {
      const result = await api("/public/inquiries", {
        method: "POST",
        body: JSON.stringify({
          // Only send contract fields; Turnstile injects its own hidden input.
          name: fields.name,
          email: fields.email,
          organization: fields.organization,
          audience: fields.audience,
          message: fields.message,
          website: fields.website,
          consent: fields.consent === "on",
          source: "connect",
          turnstileToken: token,
          requestId,
        }),
      });
      setStatus(result.message);
      form.reset();
      setRequestId(crypto.randomUUID());
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
      setToken("");
      setReset((n) => n + 1);
    }
  }

  return (
    <div
      data-page="connect"
      className="min-h-screen bg-[#070709] text-zinc-100 relative overflow-hidden px-4 sm:px-6 lg:px-8 pb-24 pt-28 sm:pt-32"
    >
      {/* Static Atmospheric Background matching website theme */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 left-1/3 -translate-x-1/2 w-[600px] h-[350px] bg-red-600/[0.08] blur-[140px] rounded-full" />
        <div className="absolute top-1/2 -right-24 w-[450px] h-[450px] bg-amber-500/[0.04] blur-[130px] rounded-full" />
        <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-red-600/[0.05] blur-[140px] rounded-full" />
        <div className="absolute inset-0 bg-grid-pattern opacity-20" />
      </div>

      <div className="relative z-10 mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
        {/* ===================================================================
            LEFT COLUMN: BRAND CUES, ONE-LINERS, AND DIRECT CHANNELS
            =================================================================== */}
        <section className="animate-connect-left space-y-6 lg:sticky lg:top-32">
          {/* Eyebrow Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-red-500/20 bg-red-950/20 text-red-400 font-mono text-[11px] uppercase tracking-[0.25em]">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            <span>Direct Engagement</span>
          </div>

          {/* Heading with brand gradient accent */}
          <div>
            <h1 className="font-['Syne',sans-serif] font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-white leading-[1.08]">
              Connect with{' '}
              <span className="bg-gradient-to-r from-red-500 via-rose-500 to-amber-400 bg-clip-text text-transparent">
                KCF.
              </span>
            </h1>
            <div className="w-16 h-1 bg-red-600 rounded-full shadow-[0_0_14px_rgba(220,38,38,0.5)] mt-3.5" />
          </div>

          {/* Context Description */}
          <p className="text-zinc-400 font-sans text-base sm:text-lg leading-relaxed max-w-xl">
            {content.description || 'For corporate consulting engagements, student initiatives, or strategic partnerships, initiate contact directly with our practice leaders.'}
          </p>

          {/* Institutional Consulting One-Liners on the Left of the Form */}
          <div className="space-y-3 pt-1 pb-1">
            <div className="p-3.5 rounded-xl border border-white/[0.07] bg-white/[0.02] flex items-start gap-3 transition-colors hover:border-red-500/30">
              <div className="p-1.5 rounded-lg bg-red-500/10 text-red-400 shrink-0 mt-0.5">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-200">
                  24-Hour Routing
                </p>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  Inquiries are triaged directly to the Executive Board and Practice Heads within 24 hours.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-white/[0.07] bg-white/[0.02] flex items-start gap-3 transition-colors hover:border-red-500/30">
              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 shrink-0 mt-0.5">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-200">
                  Forensic Scoping
                </p>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  Engagements across Strategy, Web Architecture, and Venture Finance structured from first principles.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-white/[0.07] bg-white/[0.02] flex items-start gap-3 transition-colors hover:border-red-500/30">
              <div className="p-1.5 rounded-lg bg-red-500/10 text-red-400 shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-200">
                  Institutional Discretion
                </p>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  All strategic problem statements and shared organizational details remain strictly confidential.
                </p>
              </div>
            </div>
          </div>

          {/* Direct Email Card */}
          <a
            className="group flex items-center justify-between rounded-2xl border border-white/10 bg-[#0d0d14]/90 p-4 text-zinc-200 transition-all duration-300 hover:border-red-500/40 hover:bg-red-500/[0.05] shadow-lg shadow-black/30"
            href={`mailto:${site.email}`}
          >
            <span className="flex items-center gap-3">
              <span className="rounded-xl bg-red-500/10 p-2.5 text-red-400 transition-colors group-hover:bg-red-500/20">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Direct Line
                </span>
                <span className="font-semibold text-sm text-white group-hover:text-red-300 transition-colors">
                  {site.email}
                </span>
              </span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-all group-hover:text-red-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </a>

          {/* Social Badges */}
          <div className="flex flex-wrap gap-2.5">
            {socialLinks(site).map((channel) => (
              <a
                key={channel.url}
                href={channel.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.02] px-3.5 py-1.5 font-mono text-xs text-zinc-300 transition-all hover:border-red-500/40 hover:text-white hover:bg-red-500/10"
              >
                <span>{channel.name}</span>
                <ArrowUpRight className="h-3 w-3 text-zinc-500" aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>

        {/* ===================================================================
            RIGHT COLUMN: INQUIRY TRANSMISSION FORM
            =================================================================== */}
        <form
          onSubmit={submit}
          className="animate-connect-form relative grid gap-5 overflow-hidden rounded-3xl border border-white/10 bg-[#0c0c12]/95 backdrop-blur-xl p-6 sm:p-10 shadow-2xl shadow-black/60"
        >
          {/* Top Crimson Glow Line */}
          <div className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-red-500 to-transparent" />

          {/* Form Header */}
          <div className="border-b border-zinc-800/80 pb-4 mb-1">
            <h2 className="font-['Syne',sans-serif] font-bold text-xl text-white tracking-tight">
              Inquiry Transmission
            </h2>
            <p className="font-mono text-xs text-zinc-500 mt-1">
              Direct pipeline · Executive triage queue
            </p>
          </div>

          {["name", "email", "organization"].map((name) => {
            const rawLabel = content.copy?.[name] || name;
            const labelText = name === "organization" ? rawLabel.replace(/\s*\(optional\)/i, '') : rawLabel;
            return (
              <label key={name} className="block text-xs font-mono font-medium uppercase tracking-[0.15em] text-zinc-300">
                <span className="flex items-center justify-between">
                  <span>{labelText}</span>
                  {name === "organization" && (
                    <span className="text-[10px] text-zinc-500 lowercase font-normal">optional</span>
                  )}
                </span>
                <input
                  name={name}
                  type={name === "email" ? "email" : "text"}
                  autoComplete={name === "email" ? "email" : name}
                  required={name !== "organization"}
                  maxLength={240}
                  className="mt-2 block w-full rounded-xl border border-zinc-800 bg-[#121218]/90 p-3.5 text-sm text-white font-sans outline-none transition-all duration-200 focus:border-red-500/70 focus:ring-2 focus:ring-red-500/15 hover:border-zinc-700"
                />
              </label>
            );
          })}

          <label className="block text-xs font-mono font-medium uppercase tracking-[0.15em] text-zinc-300">
            <span>{content.copy?.audience || 'I am contacting KCF as'}</span>
            <div className="relative mt-2">
              <select
                name="audience"
                className="block w-full appearance-none rounded-xl border border-zinc-800 bg-[#121218]/90 p-3.5 pr-10 text-sm text-white font-sans outline-none transition-all duration-200 focus:border-red-500/70 focus:ring-2 focus:ring-red-500/15 hover:border-zinc-700 cursor-pointer"
              >
                {(content.audiences || ['Partners', 'Students', 'Institutions', 'Press']).map((audience) => (
                  <option key={audience} value={audience} className="bg-zinc-900 text-white">
                    {audience}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-zinc-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </label>

          <label className="block text-xs font-mono font-medium uppercase tracking-[0.15em] text-zinc-300">
            <span>{content.copy?.message || 'Message'}</span>
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              className="mt-2 block w-full resize-y rounded-xl border border-zinc-800 bg-[#121218]/90 p-3.5 text-sm text-white font-sans outline-none transition-all duration-200 focus:border-red-500/70 focus:ring-2 focus:ring-red-500/15 hover:border-zinc-700"
            />
          </label>

          <label className="sr-only" aria-hidden="true">
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>

          <label className="flex items-start gap-3 text-xs leading-relaxed text-zinc-400 cursor-pointer select-none">
            <input
              name="consent"
              type="checkbox"
              required
              className="mt-0.5 h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-red-600 focus:ring-red-500 cursor-pointer"
            />
            <span>{content.copy?.consent || 'I agree that KCF may use these details to respond to my inquiry.'}</span>
          </label>

          {site.privacyUrl && (
            <a className="text-xs text-red-400 hover:text-red-300 transition-colors font-mono -mt-2 inline-block" href={site.privacyUrl}>
              {content.copy?.privacy || 'Privacy policy'}
            </a>
          )}

          <div className="pt-1">
            <Turnstile onToken={setToken} resetKey={reset} />
          </div>

          <button
            type="submit"
            disabled={busy || !token}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-6 py-3.5 font-bold text-sm text-white transition-all duration-200 hover:from-red-500 hover:to-rose-500 shadow-lg shadow-red-950/40 hover:shadow-[0_0_24px_rgba(239,68,68,0.35)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {busy ? "Sending…" : (content.copy?.submit || "Send message")}
            {!busy && <Send className="h-4 w-4" aria-hidden="true" />}
          </button>

          <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
            <span>Transmitted under strict organizational confidentiality.</span>
          </div>

          {status && (
            <div
              role="status"
              className={`p-3.5 rounded-xl text-xs font-mono border ${
                status.toLowerCase().includes('fail') || status.toLowerCase().includes('error')
                  ? 'border-red-500/30 bg-red-950/30 text-red-300'
                  : 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300'
              }`}
            >
              {status}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
