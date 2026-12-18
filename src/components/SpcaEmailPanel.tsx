import React, { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Mail, Send, X } from 'lucide-react';
import { resolveSpcaRecipient } from '../data/nzReference';
import {
  clearGmailAccessToken,
  connectGmailForSending,
  getGmailAccessToken,
} from '../firebase';
import type { AdoptionApplication } from '../types';
import {
  buildApplicationEmailBody,
  buildInquiryEmailSubject,
  buildMailtoHref,
  GmailAuthError,
  isValidEmailAddress,
  sendEmailViaGmail,
} from '../utils/gmail';

interface SpcaEmailPanelProps {
  application: {
    id?: string;
    dogName: string;
    dogBreed: string;
    shelterName: string;
    shelterPhone: string;
    shelterAddress: string;
    region: AdoptionApplication['region'];
    applicantName: string;
    email: string;
    phone: string;
    homeAddress: string;
    originSuburb: AdoptionApplication['originSuburb'];
    kidsAges: string;
    fencingType: string;
    soloHours: string;
    handoverMethod: AdoptionApplication['handoverMethod'];
    notes: string;
  };
  onToast: (msg: string) => void;
  onSent?: (recipientEmail: string, messageId: string) => void;
  onClose?: () => void;
}

function GoogleMark() {
  return (
    <svg
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      className="w-4 h-4 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export const SpcaEmailPanel: React.FC<SpcaEmailPanelProps> = ({
  application,
  onToast,
  onSent,
  onClose,
}) => {
  const spca = useMemo(
    () => resolveSpcaRecipient(application.shelterName, application.region),
    [application.shelterName, application.region]
  );

  const [recipientEmail, setRecipientEmail] = useState(spca.email);
  const [subject, setSubject] = useState(() =>
    buildInquiryEmailSubject(application.dogName, application.id)
  );
  const [body, setBody] = useState(() =>
    buildApplicationEmailBody({
      ...application,
      recipientCentreName: spca.centreName,
      isDirectSpcaMatch: spca.isDirectSpcaMatch,
    })
  );

  const [hasToken, setHasToken] = useState(() => Boolean(getGmailAccessToken()));
  const [connecting, setConnecting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sentInfo, setSentInfo] = useState<{ to: string; id: string } | null>(null);

  const mailtoHref = useMemo(
    () => buildMailtoHref({ to: recipientEmail, subject, body }),
    [recipientEmail, subject, body]
  );

  const handleConnectGmail = async () => {
    setError('');
    setConnecting(true);
    try {
      await connectGmailForSending();
      setHasToken(true);
      onToast('Gmail connected for sending your adoption inquiry.');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Allow pop-ups and try again.';
      setError(msg);
    } finally {
      setConnecting(false);
    }
  };

  const handleReviewBeforeSend = () => {
    setError('');
    if (!isValidEmailAddress(recipientEmail)) {
      setError('Enter a valid SPCA or rescue email address before sending.');
      return;
    }
    if (!subject.trim()) {
      setError('Enter an email subject line.');
      return;
    }
    setConfirming(true);
  };

  const handleConfirmSend = async () => {
    setError('');
    let token = getGmailAccessToken();
    if (!token) {
      setHasToken(false);
      setConfirming(false);
      setError('Connect Gmail with Google first to send this inquiry directly.');
      return;
    }

    setSending(true);
    try {
      const result = await sendEmailViaGmail({
        accessToken: token,
        to: recipientEmail,
        replyTo: application.email,
        subject,
        body,
      });
      setSentInfo({ to: recipientEmail.trim(), id: result.id });
      setConfirming(false);
      onToast(`Inquiry emailed to ${recipientEmail.trim()}.`);
      onSent?.(recipientEmail.trim(), result.id);
    } catch (err) {
      if (err instanceof GmailAuthError) {
        clearGmailAccessToken();
        setHasToken(false);
        setConfirming(false);
      }
      setError(err instanceof Error ? err.message : 'Unable to send email via Gmail.');
    } finally {
      setSending(false);
    }
  };

  if (sentInfo) {
    return (
      <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-2 no-print">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-teal-950">
            <CheckCircle2 className="w-4 h-4 text-teal-800 shrink-0" />
            <span>Adoption inquiry sent via Gmail</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close email panel"
              className="text-teal-800 hover:text-teal-950 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <p className="text-xs text-teal-900 leading-relaxed">
          Sent to <span className="font-mono font-semibold">{sentInfo.to}</span> ({spca.centreName}).
          Replies will go to your Gmail inbox
          {application.email ? ` (Reply-To: ${application.email})` : ''}.
        </p>
        <p className="text-[11px] text-teal-800 font-mono">Gmail Message ID: {sentInfo.id}</p>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3.5 no-print">
      <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-stone-950">
            <Mail className="w-4 h-4 text-teal-800 shrink-0" />
            <span>Email Inquiry to Regional SPCA</span>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed">
            {spca.isDirectSpcaMatch ? (
              <>
                Matched directly to <span className="font-medium text-stone-900">{spca.centreName}</span>{' '}
                (<span className="font-mono">{spca.phone}</span>).
              </>
            ) : (
              <>
                {application.shelterName} is an independent listing — routed to your regional centre,{' '}
                <span className="font-medium text-stone-900">{spca.centreName}</span>. Edit the email
                address below if you have a direct contact for {application.shelterName}.
              </>
            )}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close email panel"
            className="text-stone-500 hover:bg-stone-200/70 p-1 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs leading-relaxed">
          {error}
        </div>
      )}

      <div className="space-y-2.5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              To (SPCA Centre Email)
            </label>
            <input
              type="email"
              value={recipientEmail}
              onChange={(e) => {
                setRecipientEmail(e.target.value);
                setConfirming(false);
              }}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-mono text-stone-900 focus:outline-none focus:border-teal-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              Reply-To (Your Email)
            </label>
            <input
              type="text"
              readOnly
              value={application.email || 'Uses your Gmail address'}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-stone-100 text-xs font-mono text-stone-600"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setConfirming(false);
            }}
            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-teal-800"
          />
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">Message Preview</label>
          <textarea
            rows={7}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setConfirming(false);
            }}
            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-mono leading-relaxed text-stone-800 focus:outline-none focus:border-teal-800"
          />
        </div>
      </div>

      {/* Explicit confirmation box before sending via Gmail */}
      {confirming ? (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2.5 text-xs">
          <p className="font-semibold text-amber-950">
            Confirm sending this adoption inquiry from your Gmail account?
          </p>
          <p className="text-amber-900">
            Recipient: <span className="font-mono font-semibold">{recipientEmail.trim()}</span> ·
            Subject: <span className="font-medium">{subject}</span>
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={() => setConfirming(false)}
              className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-stone-800 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={handleConfirmSend}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 disabled:bg-stone-400 text-white text-xs font-medium cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Sending...' : 'Confirm & Send Email'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-200 bg-white hover:border-stone-300 text-xs font-medium text-stone-800 whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Mail App</span>
          </a>

          <div className="flex flex-wrap items-center gap-2">
            {hasToken ? (
              <button
                type="button"
                onClick={handleReviewBeforeSend}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send to {spca.centreName.replace(/^SPCA\s+/i, 'SPCA ')}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={connecting}
                onClick={handleConnectGmail}
                className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-white hover:bg-stone-50 border border-stone-300 text-stone-900 text-xs font-medium shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <GoogleMark />
                <span>{connecting ? 'Connecting...' : 'Sign in with Google to Send'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      <p className="text-[11px] text-stone-500 leading-relaxed">
        Uses Gmail only to send the message you confirm above. For animal emergencies, always call{' '}
        <span className="font-mono">{spca.phone}</span> or <span className="font-mono">0800 772 269</span>{' '}
        instead of emailing.
      </p>
    </div>
  );
};
