import { api } from "../../../../shared/api/client.js";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Mail, Send } from "lucide-react";
import {
  containsDisallowedMarkup,
  INQUIRY_FIELD_LIMITS,
  sanitizeEventText,
} from "@kcf/contracts";
import { useContent, useSite } from "../../content/ContentProvider.jsx";
import Turnstile from "../../../../shared/components/Turnstile.jsx";
import { socialLinks } from "../../lib/social-links.js";
import TitleUnderline from "../../components/TitleUnderline.jsx";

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
    const name = sanitizeEventText(String(fields.name || ""));
    const email = sanitizeEventText(String(fields.email || ""));
    const organization = sanitizeEventText(String(fields.organization || ""));
    const audience = sanitizeEventText(String(fields.audience || ""));
    const message = sanitizeEventText(String(fields.message || ""));

    if (!name || !email || message.length < INQUIRY_FIELD_LIMITS.messageMin) {
      setStatus(
        `Please fill in your name, email, and a message of at least ${INQUIRY_FIELD_LIMITS.messageMin} characters.`,
      );
      return;
    }
    if (
      name.length > INQUIRY_FIELD_LIMITS.nameMax ||
      email.length > INQUIRY_FIELD_LIMITS.emailMax ||
      organization.length > INQUIRY_FIELD_LIMITS.organizationMax ||
      message.length > INQUIRY_FIELD_LIMITS.messageMax
    ) {
      setStatus("One or more fields exceed the maximum allowed length.");
      return;
    }
    if (
      [name, organization, audience, message].some((v) =>
        containsDisallowedMarkup(v),
      )
    ) {
      setStatus("Form fields must be plain text without HTML tags or unsafe links.");
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      const result = await api("/public/inquiries", {
        method: "POST",
        body: JSON.stringify({
          // Only send contract fields; Turnstile injects its own hidden input.
          name,
          email,
          organization,
          audience,
          message,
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
      className="min-h-screen bg-[#070709] text-zinc-100 relative isolate overflow-x-clip px-4 sm:px-6 lg:px-8 pb-24 pt-[4.5rem]"
    >
      {/* Static Atmospheric Background matching website theme */}
      <div className="absolute inset-0 pointer-events-none -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 left-1/3 -translate-x-1/2 w-[600px] h-[350px] bg-red-600/[0.08] blur-[140px] rounded-full" />
        <div className="absolute top-1/2 -right-24 w-[450px] h-[450px] bg-amber-500/[0.04] blur-[130px] rounded-full" />
        <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-red-600/[0.05] blur-[140px] rounded-full" />
        <div className="absolute inset-0 bg-grid-pattern opacity-20" />
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
        {/* ===================================================================
            LEFT COLUMN: BRAND CUES, ILLUSTRATION, AND DIRECT CHANNELS
            =================================================================== */}
        <section className="animate-connect-left flex flex-col gap-6">
          {/* Heading with the shared neutral type and cardinal rule */}
          <div className="pt-0">
            <h1 className="font-heading font-semibold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-white leading-[1.05]">
              Connect with{' '}
              <span className="text-public-accent">KCF</span>.
            </h1>
            <TitleUnderline />
          </div>

          {/* Context Description */}
          <p className="text-zinc-400 font-sans text-base sm:text-lg leading-relaxed max-w-xl">
            {content.description || 'For corporate consulting engagements, student initiatives, or strategic partnerships, initiate contact directly with our practice leaders.'}
          </p>

          {/* Minimalist Line-Art Outline Sketch (blended transparently onto page background) */}
          <div className="w-full max-w-[300px] sm:max-w-[330px] -my-5">
            <img
              src="/connect-illustration.png"
              alt="Consulting Desk Outline Sketch"
              className="block w-full h-auto aspect-square object-contain mix-blend-screen"
              loading="eager"
            />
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
                <span className="block public-label text-[10px] uppercase tracking-wider text-zinc-500">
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
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.02] px-3.5 py-1.5 public-label text-xs text-zinc-300 transition-all hover:border-red-500/40 hover:text-white hover:bg-red-500/10"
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
            <h2 className="font-heading font-bold text-xl text-white tracking-tight">
              Inquiry Transmission
            </h2>
            <p className="public-label text-xs text-zinc-500 mt-1">
              Direct pipeline · Executive triage queue
            </p>
          </div>

          {["name", "email", "organization"].map((name) => {
            const rawLabel = content.copy?.[name] || name;
            const labelText = name === "organization" ? rawLabel.replace(/\s*\(optional\)/i, '') : rawLabel;
            return (
              <label key={name} className="block text-xs public-label font-medium uppercase tracking-[0.15em] text-zinc-300">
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
                  maxLength={
                    name === "email"
                      ? INQUIRY_FIELD_LIMITS.emailMax
                      : name === "organization"
                        ? INQUIRY_FIELD_LIMITS.organizationMax
                        : INQUIRY_FIELD_LIMITS.nameMax
                  }
                  className="mt-2 block w-full rounded-xl border border-zinc-800 bg-[#121218]/90 p-3.5 text-sm text-white font-sans outline-none transition-all duration-200 focus:border-red-500/70 focus:ring-2 focus:ring-red-500/15 hover:border-zinc-700"
                />
              </label>
            );
          })}

          <label className="block text-xs public-label font-medium uppercase tracking-[0.15em] text-zinc-300">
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

          <label className="block text-xs public-label font-medium uppercase tracking-[0.15em] text-zinc-300">
            <span>{content.copy?.message || 'Message'}</span>
            <textarea
              name="message"
              required
              minLength={INQUIRY_FIELD_LIMITS.messageMin}
              maxLength={INQUIRY_FIELD_LIMITS.messageMax}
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

          {(() => {
            const privacyUrl = site.privacyUrl?.trim();
            const isInternalPrivacy =
              !privacyUrl ||
              privacyUrl === "/privacy" ||
              privacyUrl === `${site.url}/privacy`;
            const label = content.copy?.privacy || "Privacy policy";
            if (isInternalPrivacy) {
              return (
                <Link
                  className="text-xs text-red-400 hover:text-red-300 transition-colors public-label -mt-2 inline-block"
                  to="/privacy"
                >
                  {label}
                </Link>
              );
            }
            return (
              <a
                className="text-xs text-red-400 hover:text-red-300 transition-colors public-label -mt-2 inline-block"
                href={privacyUrl}
                target="_blank"
                rel="noreferrer"
              >
                {label}
              </a>
            );
          })()}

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

          <div className="flex items-center gap-2 text-xs public-label text-zinc-500">
            <span>Transmitted under strict organizational confidentiality.</span>
          </div>

          {status && (
            <div
              role="status"
              className={`p-3.5 rounded-xl text-xs public-label border ${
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
