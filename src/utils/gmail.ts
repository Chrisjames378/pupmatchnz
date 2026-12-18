import type { AdoptionApplication } from '../types';

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function utf8ToBase64(value: string): string {
  return bytesToBase64(new TextEncoder().encode(value));
}

function utf8ToBase64Url(value: string): string {
  return utf8ToBase64(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeMimeHeader(value: string): string {
  const clean = sanitizeHeaderValue(value);
  if (/^[\x20-\x7E]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${utf8ToBase64(clean)}?=`;
}

export function isValidEmailAddress(email: string): boolean {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email.trim());
}

export function buildMailtoHref(params: {
  to: string;
  subject: string;
  body: string;
}): string {
  const cleanTo = sanitizeHeaderValue(params.to);
  const query = new URLSearchParams({
    subject: sanitizeHeaderValue(params.subject),
    body: params.body,
  });
  return `mailto:${encodeURIComponent(cleanTo)}?${query.toString().replace(/\+/g, '%20')}`;
}

export function buildInquiryEmailSubject(dogName: string, applicationId?: string): string {
  const ref = applicationId ? ` [Ref #${applicationId}]` : '';
  return `Adoption Inquiry: ${dogName}${ref} — PupMatch NZ`;
}

export function buildApplicationEmailBody(app: {
  id?: string;
  dogName: string;
  dogBreed: string;
  shelterName: string;
  shelterAddress: string;
  shelterPhone: string;
  region: string;
  applicantName: string;
  email: string;
  phone: string;
  homeAddress: string;
  originSuburb: string;
  kidsAges: string;
  fencingType: string;
  soloHours: string;
  handoverMethod: AdoptionApplication['handoverMethod'];
  notes: string;
  recipientCentreName?: string;
  isDirectSpcaMatch?: boolean;
}): string {
  const handoverLabel =
    app.handoverMethod === 'pet_flight_courier'
      ? 'Air NZ / Licensed Pet Courier Transfer'
      : app.handoverMethod === 'meet_halfway'
        ? 'Meet Halfway / Arranged Pick-Up'
        : 'Direct Drive & Shelter Meet-and-Greet';

  const routingNote =
    app.recipientCentreName && app.isDirectSpcaMatch === false
      ? `Note: ${app.shelterName} is an independent listing in ${app.region}. Please let us know if you can connect us or share advice on adopting ${app.dogName}.`
      : null;

  return [
    `Kia ora ${app.recipientCentreName || app.shelterName} team,`,
    '',
    `We would like to inquire about adopting ${app.dogName} (${app.dogBreed}).`,
    ...(routingNote ? ['', routingNote] : []),
    '',
    'APPLICATION SUMMARY',
    '------------------------------------------------------------',
    ...(app.id ? [`Reference ID      : #${app.id}`] : []),
    `Dog               : ${app.dogName} (${app.dogBreed})`,
    `Listed Place      : ${app.shelterName}`,
    `Centre Address    : ${app.shelterAddress}`,
    `Centre Phone      : ${app.shelterPhone}`,
    `Region            : ${app.region}`,
    '',
    'HOUSEHOLD DETAILS',
    '------------------------------------------------------------',
    `Applicant Name    : ${app.applicantName}`,
    `Email Address     : ${app.email}`,
    `Phone Number      : ${app.phone}`,
    `Home Address      : ${app.homeAddress}`,
    `Home Area         : ${app.originSuburb}`,
    `Children at Home  : ${app.kidsAges}`,
    `Yard & Fencing    : ${app.fencingType}`,
    `Typical Solo Hrs  : ${app.soloHours}`,
    `Transport Plan    : ${handoverLabel}`,
    '',
    'FAMILY MESSAGE & QUESTIONS',
    '------------------------------------------------------------',
    app.notes.trim() || 'We would love to arrange a phone chat or meet-and-greet at your convenience.',
    '',
    'Ngā mihi nui,',
    app.applicantName,
    app.phone,
    app.email,
  ].join('\n');
}

export class GmailAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GmailAuthError';
  }
}

export async function sendEmailViaGmail(params: {
  accessToken: string;
  to: string;
  replyTo?: string;
  subject: string;
  body: string;
}): Promise<{ id: string }> {
  const cleanTo = sanitizeHeaderValue(params.to);
  if (!isValidEmailAddress(cleanTo)) {
    throw new Error('Please enter a valid recipient SPCA email address.');
  }

  const cleanReplyTo = params.replyTo ? sanitizeHeaderValue(params.replyTo) : '';
  const headers = [
    `To: ${cleanTo}`,
    ...(cleanReplyTo && isValidEmailAddress(cleanReplyTo) ? [`Reply-To: ${cleanReplyTo}`] : []),
    `Subject: ${encodeMimeHeader(params.subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
  ];

  const bodyBase64 = utf8ToBase64(params.body);
  const rawMime = `${headers.join('\r\n')}\r\n\r\n${bodyBase64}`;
  const raw = utf8ToBase64Url(rawMime);

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (response.status === 401 || response.status === 403) {
    throw new GmailAuthError(
      'Gmail sending permission expired or was not granted. Please reconnect with Google.'
    );
  }

  const data = (await response.json().catch(() => ({}))) as {
    id?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.id) {
    throw new Error(data.error?.message || 'Unable to send email through Gmail right now.');
  }

  return { id: data.id };
}
