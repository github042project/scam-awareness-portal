/**
 * Mail-domain check (server only).
 * ==========================================================================
 * A frictionless "does this email's provider actually exist?" test for the
 * open sign-in. We look up the domain's MX records (its mail servers), and
 * fall back to A/AAAA host records (RFC 5321 treats a host with no MX as its
 * own mail server). This catches typos and made-up domains — you@gmial.con,
 * you@notarealdomain.xyz — without sending anything. It does NOT prove the
 * exact mailbox exists; only a confirmation email can do that.
 *
 * Fail-open: a DNS timeout or server/network error returns true, so a blip
 * never locks a real person out. We only return false when the domain
 * definitively has no mail or host records (it doesn't resolve: ENOTFOUND /
 * ENODATA).
 *
 * The resolver is injectable so the decision logic can be unit-tested without
 * real network DNS.
 */
import { resolve4, resolve6, resolveMx } from "node:dns/promises";

const TIMEOUT_MS = 5000;

export type DnsResolvers = {
  mx: (domain: string) => Promise<{ exchange: string }[]>;
  a: (domain: string) => Promise<string[]>;
  aaaa: (domain: string) => Promise<string[]>;
};

const nodeResolvers: DnsResolvers = { mx: resolveMx, a: resolve4, aaaa: resolve6 };

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("dns-timeout")), TIMEOUT_MS)),
  ]);
}

/** Only a definitive "no such domain / no records" lets us reject. */
function noSuchRecord(err: unknown): boolean {
  const code = (err as NodeJS.ErrnoException)?.code;
  return code === "ENOTFOUND" || code === "ENODATA";
}

export async function mailDomainExists(email: string, resolvers: DnsResolvers = nodeResolvers): Promise<boolean> {
  const domain = email.split("@")[1]?.trim().toLowerCase();
  if (!domain || !domain.includes(".") || domain.includes("..") || domain.endsWith(".")) return false;

  // 1) Mail servers — the normal case for any real email provider.
  try {
    const mx = await withTimeout(resolvers.mx(domain));
    if (mx.some((r) => r.exchange)) return true;
  } catch (err) {
    if (!noSuchRecord(err)) return true; // timeout / network error → don't block
  }
  // 2) No MX: a host record still means the domain can receive mail.
  for (const lookup of [resolvers.a, resolvers.aaaa]) {
    try {
      const hosts = await withTimeout(lookup(domain));
      if (hosts.length) return true;
    } catch (err) {
      if (!noSuchRecord(err)) return true;
    }
  }
  return false;
}
