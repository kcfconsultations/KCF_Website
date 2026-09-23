import { api } from "../../../shared/api/client.js";
import React, { useState } from "react";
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
      className="min-h-screen pt-32 pb-24 max-w-5xl mx-auto px-6"
    >
      <h1 className="text-4xl sm:text-6xl font-extrabold text-white">
        {content.title}
      </h1>
      <p className="text-zinc-400 my-6">{content.description}</p>
      <a className="text-red-400" href={`mailto:${site.email}`}>
        {site.email}
      </a>
      <div className="flex gap-4 mt-4 mb-8">
        {socialLinks(site).map((c) => (
          <a key={c.url} href={c.url} target="_blank" rel="noreferrer">
            {c.name}
          </a>
        ))}
      </div>
      <form
        onSubmit={submit}
        className="grid gap-5 rounded-2xl bg-[#0c0c10] border border-zinc-800 p-6 sm:p-10"
      >
        {["name", "email", "organization"].map((name) => (
          <label key={name}>
            {content.copy[name]}
            <input
              name={name}
              type={name === "email" ? "email" : "text"}
              required={name !== "organization"}
              maxLength={240}
              className="mt-2 block w-full rounded bg-zinc-900 border border-zinc-700 p-3"
            />
          </label>
        ))}
        <label>
          {content.copy.audience}
          <select
            name="audience"
            className="mt-2 block w-full rounded bg-zinc-900 border border-zinc-700 p-3"
          >
            {content.audiences.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          {content.copy.message}
          <textarea
            name="message"
            required
            minLength={10}
            maxLength={5000}
            rows={6}
            className="mt-2 block w-full rounded bg-zinc-900 border border-zinc-700 p-3"
          />
        </label>
        <label className="sr-only" aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <label className="flex gap-3 items-start">
          <input name="consent" type="checkbox" required className="mt-1" />
          {content.copy.consent}
        </label>
        {site.privacyUrl && (
          <a href={site.privacyUrl}>{content.copy.privacy}</a>
        )}
        <Turnstile onToken={setToken} resetKey={reset} />
        <button
          disabled={busy || !token}
          className="rounded-lg bg-red-600 text-white font-bold px-6 py-3 disabled:opacity-50"
        >
          {busy ? "Sending…" : content.copy.submit}
        </button>
        <p role="status">{status}</p>
      </form>
    </div>
  );
}
