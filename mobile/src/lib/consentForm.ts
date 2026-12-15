/**
 * The full consent form a client reads (or has read to them) before photos or videos are taken.
 * PLACEHOLDER WORDING: Hope Place replaces these pages with its own form. Change VERSION whenever the wording
 * changes, so each visit records which version the client agreed to.
 */
export const CONSENT_FORM_VERSION = 'v0-placeholder';

export const CONSENT_FORM_PAGES: { title: string; body: string }[] = [
  {
    title: 'About this visit',
    body: 'Hope Place caseworkers visit to understand how your family is doing and what help may fit. What you share is used to plan support for you. You can stop the visit or skip any question at any time.',
  },
  {
    title: 'Photos, videos and recordings',
    body: 'With your agreement, the caseworker may take photos or videos of your home and family, or record the conversation, so details are not lost. You can ask for faces to be blurred. You can say no to any of these and still get help.',
  },
  {
    title: 'How your information is kept',
    body: "Your information is saved on the caseworker's phone and sent to Hope Place's own computer when there is signal. Only Hope Place staff working on your case can see it. It is kept for [how long, to be set by Hope Place].",
  },
  {
    title: 'Your choices',
    body: 'You can change your mind at any time by telling your caseworker or calling Hope Place at [phone number, to be added]. Agreeing today covers this visit only.',
  },
];

export const isPlaceholderForm = CONSENT_FORM_VERSION.includes('placeholder');
