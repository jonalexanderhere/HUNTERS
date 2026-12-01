import dns from 'node:dns/promises';
import net from 'node:net';
import { isValidDomain } from './security.js';

export interface TechDetectionResult {
  domain: string;
  techStack: string[];
  ipOrNode: string;
  serverHeader: string | null;
  httpStatus: number | null;
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map(Number);
  return (
    ((parts[0] << 24) >>> 0) +
    ((parts[1] << 16) >>> 0) +
    ((parts[2] << 8) >>> 0) +
    (parts[3] >>> 0)
  );
}

function inCidr4(ipInt: number, base: string, bits: number): boolean {
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipInt & mask) === (ipv4ToInt(base) & mask);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) {
    const n = ipv4ToInt(ip);
    return (
      inCidr4(n, '0.0.0.0', 8) ||
      inCidr4(n, '10.0.0.0', 8) ||
      inCidr4(n, '100.64.0.0', 10) ||
      inCidr4(n, '127.0.0.0', 8) ||
      inCidr4(n, '169.254.0.0', 16) ||
      inCidr4(n, '172.16.0.0', 12) ||
      inCidr4(n, '192.0.0.0', 24) ||
      inCidr4(n, '192.0.2.0', 24) ||
      inCidr4(n, '192.168.0.0', 16) ||
      inCidr4(n, '198.18.0.0', 15) ||
      inCidr4(n, '224.0.0.0', 4) ||
      inCidr4(n, '240.0.0.0', 4)
    );
  }

  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice(7);
      if (net.isIP(mapped) === 4) return isPrivateOrReservedIp(mapped);
    }
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA fc00::/7
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // Link-local fe80::/10
    }
    if (lower.startsWith('ff')) return true; // Multicast
    return false;
  }

  return true;
}

function fingerprintFromResponse(
  headers: Headers,
  html: string,
  usedHttps: boolean
): { techStack: string[]; serverHeader: string | null } {
  const detected = new Set<string>();
  const serverHeader = headers.get('server');
  const poweredBy = headers.get('x-powered-by') ?? '';
  const setCookie = headers.get('set-cookie') ?? '';
  const via = headers.get('via') ?? '';

  if (usedHttps) detected.add('HTTPS / TLS');

  const srvLower = (serverHeader ?? '').toLowerCase();
  const powLower = poweredBy.toLowerCase();
  const cookieLower = setCookie.toLowerCase();
  const viaLower = via.toLowerCase();
  const htmlLower = html.toLowerCase();

  // Edge / CDN / Hosting
  if (headers.has('cf-ray') || srvLower.includes('cloudflare')) detected.add('Cloudflare');
  if (headers.has('x-vercel-id') || srvLower.includes('vercel')) detected.add('Vercel Edge');
  if (headers.has('x-amz-cf-id') || viaLower.includes('cloudfront')) detected.add('AWS CloudFront');
  if (headers.has('x-served-by') && headers.get('x-served-by')?.includes('cache-')) {
    detected.add('Fastly CDN');
  }
  if (srvLower.includes('nginx')) detected.add('Nginx');
  if (srvLower.includes('apache')) detected.add('Apache HTTP');
  if (srvLower.includes('litespeed')) detected.add('LiteSpeed');
  if (srvLower.includes('openresty')) detected.add('OpenResty');
  if (srvLower.includes('kong')) detected.add('Kong Gateway');

  // Backend / Runtime
  if (powLower.includes('express') || cookieLower.includes('connect.sid')) {
    detected.add('Node.js / Express');
  } else if (powLower.includes('next.js')) {
    detected.add('Next.js');
  }
  if (powLower.includes('php') || cookieLower.includes('phpsessid')) detected.add('PHP');
  if (cookieLower.includes('laravel_session') || cookieLower.includes('xsrf-token')) {
    detected.add('Laravel');
  }
  if (powLower.includes('asp.net') || cookieLower.includes('asp.net_sessionid')) {
    detected.add('ASP.NET');
  }
  if (cookieLower.includes('jsessionid') || htmlLower.includes('spring')) {
    detected.add('Java / Spring');
  }
  if (cookieLower.includes('csrftoken') && htmlLower.includes('csrfmiddlewaretoken')) {
    detected.add('Django');
  }
  if (cookieLower.includes('_rails') || headers.has('x-runtime')) {
    detected.add('Ruby on Rails');
  }

  // Frontend / CMS / Frameworks
  if (htmlLower.includes('/_next/static') || htmlLower.includes('__next_data__')) {
    detected.add('Next.js');
  }
  if (htmlLower.includes('/_nuxt/') || htmlLower.includes('__nuxt')) detected.add('Nuxt');
  if (htmlLower.includes('data-reactroot') || htmlLower.includes('react')) detected.add('React');
  if (htmlLower.includes('ng-version') || htmlLower.includes('ng-app')) detected.add('Angular');
  if (htmlLower.includes('wp-content/') || htmlLower.includes('wp-includes/')) {
    detected.add('WordPress');
  }
  if (htmlLower.includes('cdn.shopify.com')) detected.add('Shopify');
  if (htmlLower.includes('astro-island') || htmlLower.includes('astro')) detected.add('Astro');
  if (htmlLower.includes('tailwindcss') || htmlLower.includes('--tw-')) {
    detected.add('Tailwind CSS');
  }
  if (htmlLower.includes('bootstrap')) detected.add('Bootstrap');
  if (htmlLower.includes('graphql')) detected.add('GraphQL');

  // Security Header posture hints
  if (headers.has('strict-transport-security')) detected.add('HSTS');
  if (headers.has('content-security-policy')) detected.add('CSP');

  if (detected.size === 0) {
    detected.add('HTTP Service');
  }

  return {
    techStack: Array.from(detected).slice(0, 8),
    serverHeader: serverHeader ?? null,
  };
}

async function probeUrl(url: string): Promise<{ res: Response; html: string } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'HUNTERS-Recon-Probe/1.0',
        Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
      },
    });
    const text = await res.text();
    return { res, html: text.slice(0, 65536) };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function detectTechStack(domain: string): Promise<TechDetectionResult> {
  const cleanDomain = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '');

  if (!isValidDomain(cleanDomain)) {
    throw new Error('INVALID_DOMAIN');
  }

  let resolvedIps: string[] = [];
  try {
    const records = await Promise.race([
      dns.lookup(cleanDomain, { all: true }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('DNS_TIMEOUT')), 2500)
      ),
    ]);
    resolvedIps = records.map((r) => r.address);
  } catch {
    return {
      domain: cleanDomain,
      techStack: ['Unresolved DNS', 'HTTPS'],
      ipOrNode: 'DNS-UNRESOLVED',
      serverHeader: null,
      httpStatus: null,
    };
  }

  if (resolvedIps.length === 0 || resolvedIps.some((ip) => isPrivateOrReservedIp(ip))) {
    throw new Error('SSRF_BLOCKED_TARGET');
  }

  const primaryIp = resolvedIps[0];

  const httpsProbe = await probeUrl(`https://${cleanDomain}`);
  if (httpsProbe) {
    const fp = fingerprintFromResponse(httpsProbe.res.headers, httpsProbe.html, true);
    return {
      domain: cleanDomain,
      techStack: fp.techStack,
      ipOrNode: primaryIp,
      serverHeader: fp.serverHeader,
      httpStatus: httpsProbe.res.status,
    };
  }

  const httpProbe = await probeUrl(`http://${cleanDomain}`);
  if (httpProbe) {
    const fp = fingerprintFromResponse(httpProbe.res.headers, httpProbe.html, false);
    return {
      domain: cleanDomain,
      techStack: fp.techStack,
      ipOrNode: primaryIp,
      serverHeader: fp.serverHeader,
      httpStatus: httpProbe.res.status,
    };
  }

  return {
    domain: cleanDomain,
    techStack: ['Public Host', 'HTTPS'],
    ipOrNode: primaryIp,
    serverHeader: null,
    httpStatus: null,
  };
}
