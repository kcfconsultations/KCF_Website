import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Mail, Radio, Sparkles, X } from 'lucide-react';
import ModalDialog from './ModalDialog';

const channels = [
  {
    id: 'partners',
    label: 'Partners',
    title: 'Partner desk loading',
    detail: 'A cleaner path for advisory collaborations, event partnerships, and sponsor conversations is being prepared.',
  },
  {
    id: 'students',
    label: 'Students',
    title: 'Student connect queue',
    detail: 'Event updates and public community channels will be routed here once the Connect hub is live.',
  },
  {
    id: 'press',
    label: 'Press',
    title: 'Signal room pending',
    detail: 'Official announcements, media notes, and public contact pathways are being organized for launch.',
  },
];

export default function ContactModal({ isOpen, onClose }) {
  const [activeChannel, setActiveChannel] = useState(channels[0]);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const copyTimer = useRef(null);
  const [radarPosition, setRadarPosition] = useState({ x: 50, y: 50 });

  useEffect(() => {
    return () => clearTimeout(copyTimer.current);
  }, [isOpen]);

  const handleClose = () => {
    setCopied(false);
    setCopyError('');
    onClose();
  };

  if (!isOpen) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('kcf.consultations@gmail.com');
      setCopied(true);
      setCopyError('');
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
      setCopyError('Copy unavailable. Select the email address or use the email link.');
    }
  };

  const handleMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setRadarPosition({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <ModalDialog isOpen={isOpen} onClose={handleClose} labelledBy="contact-dialog-title" component="contact-dialog">
      <div
        data-part="panel"
        onMouseMove={handleMove}
        className="relative w-full max-w-3xl bg-[#0c0c11] border border-zinc-700/80 rounded-2xl p-6 sm:p-8 shadow-2xl my-8 overflow-hidden"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(460px circle at ${radarPosition.x}% ${radarPosition.y}%, rgba(239, 68, 68, 0.16), transparent 65%)`,
          }}
        />
        <div className="absolute inset-0 bg-grid-pattern opacity-20 pointer-events-none" />
        <div className="absolute -top-20 -right-20 w-80 h-80 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-start justify-between pb-5 border-b border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-red-400 font-bold mb-1">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>CONNECT HUB STATUS</span>
            </div>
            <h2 id="contact-dialog-title" className="text-2xl sm:text-4xl font-extrabold text-white">
              Connect page coming soon.
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer"
            aria-label="Close Connect Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-5 gap-6 pt-6">
          <div className="lg:col-span-3 space-y-5">
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              KCF is rebuilding Connect into a focused hub for partnerships, student updates, and official communication. Until then, the official inbox remains active.
            </p>

            <div role="group" aria-label="Contact audience" data-part="channel-selector" className="flex flex-wrap gap-2">
              {channels.map((channel) => (
                <button
                  key={channel.id}
                  aria-pressed={activeChannel.id === channel.id}
                  aria-controls="contact-channel-detail"
                  onClick={() => setActiveChannel(channel)}
                  className={`px-4 py-2 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                    activeChannel.id === channel.id
                      ? 'bg-red-600 text-white border-red-500 shadow-lg shadow-red-600/30'
                      : 'bg-zinc-950/80 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                  }`}
                >
                  {channel.label}
                </button>
              ))}
            </div>

            <div id="contact-channel-detail" data-part="channel-detail" aria-live="polite" className="rounded-2xl bg-zinc-950/80 border border-zinc-800 p-5">
              <div className="text-xs font-mono uppercase tracking-widest text-red-400 mb-2">
                {activeChannel.title}
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {activeChannel.detail}
              </p>
            </div>

            <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-zinc-300 text-xs sm:text-sm font-mono">
                <Mail className="w-4 h-4 text-red-500 shrink-0" />
                <a href="mailto:kcf.consultations@gmail.com" className="text-red-400 hover:underline font-bold break-all">
                  kcf.consultations@gmail.com
                </a>
              </div>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono transition-colors cursor-pointer"
                title="Copy Email Address"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <p role="status" className="text-xs text-zinc-300">{copyError || (copied ? 'Email address copied.' : '')}</p>

            <div data-part="social-links" className="flex flex-wrap gap-3">
              <a
                href="https://www.linkedin.com/company/kcf-kiit/posts/?feedView=all"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-red-500/50 text-zinc-300 hover:text-white text-xs font-mono transition-all"
              >
                <ExternalLink className="w-4 h-4 text-red-500" />
                <span>LinkedIn</span>
              </a>
              <a
                href="https://www.instagram.com/kcf_kiit?igsi=MTU2cDVheHl3dTNiMg=="
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-red-500/50 text-zinc-300 hover:text-white text-xs font-mono transition-all"
              >
                <Sparkles className="w-4 h-4 text-red-500" />
                <span>Instagram</span>
              </a>
            </div>
          </div>

          <div data-part="decorative-radar" aria-hidden="true" className="lg:col-span-2 flex items-center justify-center">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-zinc-800 bg-zinc-950/70 overflow-hidden">
              <div className="absolute inset-4 rounded-full border border-red-500/30 animate-spin-slow" />
              <div className="absolute inset-10 rounded-full border border-dashed border-zinc-700 animate-spin-reverse-slow" />
              <div className="absolute inset-16 rounded-full border border-zinc-800" />
              <div className="absolute inset-0 animate-spin-slow">
                <div className="w-1/2 h-1/2 bg-gradient-to-br from-red-600/35 via-red-600/5 to-transparent origin-bottom-right rounded-tl-full" />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <img src="/kcf-logo.png" alt="KCF Logo" className="w-28 h-28 object-contain drop-shadow-[0_0_24px_rgba(239,68,68,0.55)]" />
              </div>
              <div className="absolute bottom-8 inset-x-0 text-center">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/70 border border-zinc-800 text-[10px] font-mono text-zinc-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  COMING SOON
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
