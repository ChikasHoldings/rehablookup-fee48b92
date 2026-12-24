/**
 * Emails this visitor confirmed with a code since the page was opened, so a second inquiry doesn't ask
 * again. Kept in memory only: nothing is stored on the device, and no server is asked whether an email
 * was confirmed, because that answer would be open to anyone who types the email.
 */
const confirmed = new Set<string>();

const normalize = (email: string) => email.trim().toLowerCase();

export const rememberConfirmedEmail = (email: string) => void confirmed.add(normalize(email));
export const isEmailConfirmedHere = (email: string) => confirmed.has(normalize(email));
export const forgetConfirmedEmails = () => confirmed.clear();
