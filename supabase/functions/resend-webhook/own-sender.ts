// The Resend account also sends mail for other businesses, and its webhook reports every message.
// Only mail sent from these domains belongs in this database.
const OWN_DOMAINS = ["rehablookup.com", "rehabregistry.com"];

/** True when the message came from one of our domains, or the event names no sender. */
export function isOwnSender(from: unknown): boolean {
  if (typeof from !== "string" || !from.trim()) return true;
  const address = from.match(/<([^<>]*)>\s*$/)?.[1] ?? from;
  const domain = address.slice(address.lastIndexOf("@") + 1).trim().toLowerCase();
  return OWN_DOMAINS.some((own) => domain === own || domain.endsWith(`.${own}`));
}
