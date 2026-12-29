/**
 * Hosted Postgres URLs use sslmode=require. pg currently treats that as full certificate
 * checking but plans to weaken it, so this asks for full checking by name.
 */
export function withVerifiedTls(url: string): string {
  return url.replace(/([?&]sslmode=)(require|prefer|verify-ca)\b/, "$1verify-full");
}
