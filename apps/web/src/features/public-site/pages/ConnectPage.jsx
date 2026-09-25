import { api } from "../../../shared/api/client.js";
import React, { useState } from "react";
import { ArrowUpRight, Mail, Send, ShieldCheck } from "lucide-react";
import { useContent, useSite } from "../content/ContentProvider.jsx";
import Turnstile from "../../../shared/components/Turnstile.jsx";
import { socialLinks } from "../lib/social-links.js";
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
      className="min-h-screen px-6 pb-24 pt-32"
    >
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <section className="lg:sticky lg:top-32">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.28em] text-red-400">
            Start a conversation
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            {content.title}
          </h1>
          <p className="my-6 max-w-xl text-lg leading-8 text-zinc-400">
            {content.description}
          </p>
          <a
            className="group flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-zinc-200 transition-colors hover:border-red-500/40 hover:bg-red-500/5"
            href={`mailto:${site.email}`}
          >
            <span className="flex items-center gap-3">
              <span className="rounded-xl bg-red-500/10 p-2 text-red-400">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-xs uppercase tracking-wider text-zinc-500">
                  Email KCF
                </span>
                <span className="font-semibold">{site.email}</span>
              </span>
            </span>
            <ArrowUpRight className="h-5 w-5 text-zinc-500 transition-colors group-hover:text-red-400" aria-hidden="true" />
          </a>
          <div className="mt-4 flex flex-wrap gap-3">
            {socialLinks(site).map((channel) => (
              <a
                key={channel.url}
                href={channel.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 px-4 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
              >
                {channel.name}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>

        <form
          onSubmit={submit}
          className="relative grid gap-5 overflow-hidden rounded-3xl border border-white/10 bg-[#0c0c10] p-6 shadow-2xl shadow-black/30 sm:p-10"
        >
          <div className="absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-red-500 to-transparent" />
          {["name", "email", "organization"].map((name) => (
            <label key={name} className="text-sm font-medium text-zinc-300">
              {content.copy[name]}
              <input
                name={name}
                type={name === "email" ? "email" : "text"}
                autoComplete={name === "email" ? "email" : name}
                required={name !== "organization"}
                maxLength={240}
                className="mt-2 block w-full rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-white outline-none transition focus:border-red-500/70 focus:ring-2 focus:ring-red-500/10"
              />
            </label>
          ))}
          <label className="text-sm font-medium text-zinc-300">
            {content.copy.audience}
            <select
              name="audience"
              className="mt-2 block w-full rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-white outline-none transition focus:border-red-500/70 focus:ring-2 focus:ring-red-500/10"
            >
              {content.audiences.map((audience) => (
                <option key={audience}>{audience}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-zinc-300">
            {content.copy.message}
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={5000}
              rows={6}
              className="mt-2 block w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-white outline-none transition focus:border-red-500/70 focus:ring-2 focus:ring-red-500/10"
            />
          </label>
          <label className="sr-only" aria-hidden="true">
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-zinc-400">
            <input
              name="consent"
              type="checkbox"
              required
              className="mt-1 h-4 w-4 accent-red-600"
            />
            {content.copy.consent}
          </label>
          {site.privacyUrl && (
            <a className="text-sm text-red-400 hover:text-red-300" href={site.privacyUrl}>
              {content.copy.privacy}
            </a>
          )}
          <Turnstile onToken={setToken} resetKey={reset} />
          <button
            disabled={busy || !token}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3.5 font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Sending…" : content.copy.submit}
            {!busy && <Send className="h-4 w-4" aria-hidden="true" />}
          </button>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            Your details are used only to respond to this request.
          </div>
          <p role="status" className="min-h-6 text-sm text-zinc-300">
            {status}
          </p>
        </form>
      </div>
    </div>
  );
}
