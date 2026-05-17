export const runtime = 'nodejs'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import axios from 'axios'
import { SocksProxyAgent } from 'socks-proxy-agent'
import * as cheerio from 'cheerio'
import { analyzeThreatIntelligence } from '../../../lib/threat-intel'

const TOR_SOCKS_URL = process.env.TOR_SOCKS_URL || 'socks5h://127.0.0.1:9050'
const PROXY_SOCKS_URL = process.env.PROXY_SOCKS_URL || process.env.TOR_SOCKS_URL || 'socks5h://127.0.0.1:9050'
const TIMEOUT_MS = Number(process.env.TOR_TIMEOUT_MS || 300000)
const RETRIES = Number(process.env.TOR_RETRIES || 2)

function absolutize(baseUrl: string, maybeUrl: string | undefined | null): string | null {
  if (!maybeUrl) return null
  try {
    return new URL(maybeUrl, baseUrl).toString()
  } catch {
    return null
  }
}

function rewriteHtml(html: string, baseUrl: string, mode: string, securitySettings: any, ti?: { score: number; category: string }) {
  const $ = cheerio.load(html)
  const proxy = (u: string | null) => (u ? `/api/proxy?url=${encodeURIComponent(u)}&mode=${encodeURIComponent(mode)}` : null)

  // Rewrite links and resources
  $('a[href]').each((_, el) => {
    const abs = absolutize(baseUrl, $(el).attr('href'))
    const prox = proxy(abs)
    if (prox) $(el).attr('href', prox)
  })

  $('[src]').each((_, el) => {
    const abs = absolutize(baseUrl, $(el).attr('src'))
    const prox = proxy(abs)
    if (prox) $(el).attr('src', prox)
  })

  $('link[href]').each((_, el) => {
    const abs = absolutize(baseUrl, $(el).attr('href'))
    const prox = proxy(abs)
    if (prox) $(el).attr('href', prox)
  })

  $('form[action]').each((_, el) => {
    const abs = absolutize(baseUrl, $(el).attr('action'))
    const prox = proxy(abs)
    if (prox) $(el).attr('action', prox)
  })

  $('[srcset]').each((_, el) => {
    const srcset = ($(el).attr('srcset') || '').split(',').map(s => s.trim())
    const rewritten = srcset.map(entry => {
      const [url, descriptor] = entry.split(/\s+/, 2)
      const abs = absolutize(baseUrl, url)
      const prox = proxy(abs)
      return [prox || url, descriptor].filter(Boolean).join(' ')
    })
    $(el).attr('srcset', rewritten.join(', '))
  })

  // Security features based on settings
  if (!securitySettings.javascriptEnabled) {
    // Remove or disable JavaScript
    $('script').remove()
    $('[onclick]').removeAttr('onclick')
    $('[onload]').removeAttr('onload')
    $('[onerror]').removeAttr('onerror')
    $('[onmouseover]').removeAttr('onmouseover')
    $('[onmouseout]').removeAttr('onmouseout')
    $('[onsubmit]').removeAttr('onsubmit')
  }

  if (!securitySettings.cookiesEnabled) {
    // Remove cookie-related meta tags
    $('meta[http-equiv="Set-Cookie"]').remove()
  }

  if (securitySettings.httpsOnly) {
    // Force HTTPS for clearnet only; do not upgrade .onion
    $('a[href^="http:"]').each((_, el) => {
      const href = $(el).attr('href')
      if (!href) return
      try {
        const u = new URL(href, baseUrl)
        if (!u.hostname.endsWith('.onion')) {
          $(el).attr('href', href.replace('http:', 'https:'))
        }
      } catch {}
    })
  }

  // Block dangerous downloads
  if (securitySettings.blockDangerousDownloads) {
    const dangerousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com', '.jar', '.msi', '.dmg', '.deb', '.rpm']
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href') || ''
      const ext = href.toLowerCase().substring(href.lastIndexOf('.'))
      if (dangerousExtensions.includes(ext)) {
        $(el).attr('href', 'javascript:void(0)')
        $(el).attr('onclick', 'alert("Dangerous download blocked for security reasons.")')
        $(el).addClass('download-blocked')
      }
    })
  }

  // Remove CSP/meta that could block rendering inside our iframe
  $('meta[http-equiv="Content-Security-Policy"]').remove()
  $('meta[http-equiv="content-security-policy"]').remove()

  // Add security headers and scripts
  $('head').append(`
    <script>
      // Disable WebRTC to avoid local IP leaks
      if (typeof RTCPeerConnection !== 'undefined') {
        const _RTCPeer = RTCPeerConnection
        // Override to block STUN
        // @ts-ignore
        window.RTCPeerConnection = function(...args) {
          const pc = new _RTCPeer({ iceServers: [] })
          pc.createDataChannel('blocked')
          return pc
        }
      }

      // Block WebSocket to reduce active fingerprinting and leaks
      try {
        const _WS = window.WebSocket
        Object.defineProperty(window, 'WebSocket', { value: function() { throw new Error('WebSocket disabled for privacy'); } })
      } catch {}

      // Block sendBeacon
      try {
        if (navigator && 'sendBeacon' in navigator) {
          navigator.sendBeacon = function() { return false }
        }
      } catch {}

      // Block Service Workers registration and push
      try {
        if (navigator.serviceWorker) {
          const sw = navigator.serviceWorker
          sw.register = async function() { throw new Error('ServiceWorker disabled') }
          sw.getRegistration = async function() { return undefined }
          sw.ready = Promise.reject(new Error('ServiceWorker disabled'))
        }
      } catch {}

      // Normalize common navigator properties to reduce entropy
      try {
        const spoofUA = 'Mozilla/5.0 (Windows NT 10.0; rv:115.0) Gecko/20100101 Firefox/115.0'
        const overwrite = (obj, prop, val) => {
          try { Object.defineProperty(obj, prop, { get: () => val, configurable: true }) } catch {}
        }
        overwrite(navigator, 'userAgent', spoofUA)
        overwrite(navigator, 'platform', 'Win32')
        overwrite(navigator, 'language', 'en-US')
        overwrite(navigator, 'languages', ['en-US', 'en'])
        overwrite(navigator, 'hardwareConcurrency', 2)
        overwrite(navigator, 'deviceMemory', 2)
        overwrite(navigator, 'webdriver', false)
      } catch {}

      // Block dangerous downloads
      document.addEventListener('click', function(e) {
        if (e.target.tagName === 'A') {
          const href = e.target.href;
          const dangerousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com', '.jar', '.msi', '.dmg', '.deb', '.rpm'];
          const ext = href.toLowerCase().substring(href.lastIndexOf('.'));
          if (dangerousExtensions.includes(ext)) {
            e.preventDefault();
            window.parent.postMessage({
              type: 'download',
              filename: href.split('/').pop()
            }, '*');
            return false;
          }
        }
      });

      // Block fingerprinting attempts
      if (${securitySettings.blockFingerprinting}) {
        // Override canvas fingerprinting
        const originalGetContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
          const context = originalGetContext.call(this, type, ...args);
          if (type === '2d') {
            const originalToDataURL = context.toDataURL;
            context.toDataURL = function() {
              return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
            };
          }
          return context;
        };

        // Override WebGL fingerprinting
        const getParameter = WebGLRenderingContext.prototype.getParameter;
        WebGLRenderingContext.prototype.getParameter = function(parameter) {
          if (parameter === 37445) {
            return 'Intel Open Source Technology Center';
          }
          if (parameter === 37446) {
            return 'Mesa DRI Intel(R) HD Graphics (Skylake GT2)';
          }
          return getParameter.call(this, parameter);
        };
      }

      // Block popups
      if (${Boolean(securitySettings.blockPopups)}) {
        try {
          window.open = function() { return null }
        } catch {}
      }

      // Block autoplay
      if (${Boolean(securitySettings.blockAutoplay)}) {
        try {
          const _play = HTMLMediaElement.prototype.play
          HTMLMediaElement.prototype.play = function(...args) {
            return Promise.reject(new Error('Autoplay blocked'))
          }
        } catch {}
      }
    </script>
  `)

  // Post TI analysis to parent if available
  if (ti) {
    $('head').append(`
      <script>
        try {
          window.parent && window.parent.postMessage({ type: 'ti', score: ${ti.score}, category: ${JSON.stringify(ti.category)} }, '*');
        } catch (e) {}
      </script>
    `)
  }

  return $.html()
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const rawUrl = searchParams.get('url')
  if (!rawUrl) return NextResponse.json({ ok: false, error: 'Missing url' }, { status: 400 })
  
  let targetUrl: string
  try {
    // Decode the URL properly
    const decodedUrl = decodeURIComponent(rawUrl)
    
    // If it's a redirect URL from Ahmia, extract the actual onion URL
    if (decodedUrl.includes('/search/redirect')) {
      const url = new URL(decodedUrl, 'https://ahmia.fi')
      const redirectUrl = url.searchParams.get('redirect_url')
      if (redirectUrl && redirectUrl.includes('.onion')) {
        targetUrl = redirectUrl
      } else {
        return NextResponse.json({ ok: false, error: 'Invalid redirect URL' }, { status: 400 })
      }
    } else {
      targetUrl = new URL(decodedUrl).toString()
    }
  } catch (error) {
    console.error('URL parsing error:', error)
    return NextResponse.json({ ok: false, error: 'Invalid url format' }, { status: 400 })
  }

  const mode = searchParams.get('mode') || 'direct'
  const forceTorOnly = process.env.FORCE_TOR_ONLY === '1' || process.env.FORCE_TOR_ONLY === 'true'
  const onionOnly = ((process.env.ONION_ONLY ?? '1') === '1') || ((process.env.ONION_ONLY ?? 'true') === 'true')
  const socksUrl = mode === 'proxy' ? PROXY_SOCKS_URL : TOR_SOCKS_URL
  const agent = new SocksProxyAgent(socksUrl)

  // Parse security settings
  const securitySettings = {
    javascriptEnabled: searchParams.get('js') === '1',
    cookiesEnabled: searchParams.get('cookies') === '1',
    httpsOnly: searchParams.get('https') === '1',
    blockDangerousDownloads: true,
    blockFingerprinting: true,
    strictPrivacy: searchParams.get('strict') === '1',
    blockThirdParty: searchParams.get('tp') === '1',
    letterboxing: searchParams.get('lb') === '1',
    showTiBadge: searchParams.get('ti') === '1',
    blockPopups: searchParams.get('pp') === '1',
    blockAutoplay: searchParams.get('ap') === '1',
    blockDangerousContent: searchParams.get('dp') === '1',
  }

  try {
    if (onionOnly && !targetUrl.includes('.onion')) {
      return NextResponse.json({ ok: false, error: 'Non-onion destinations are blocked' }, { status: 400 })
    }

    // Normalize privacy-sensitive headers similar to Tor Browser policy
    // Build outbound headers, drop privacy-sensitive ones from client
    const outboundHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; rv:102.0) Gecko/20100101 Firefox/102.0',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Connection': 'close',
      'Pragma': 'no-cache',
      'Cache-Control': 'no-cache',
      'DNT': '1',
    }
    // Do not forward referer/origin cross-site; add same-origin referer only
    try {
      const originUrl = new URL(targetUrl)
      if (originUrl.origin === originUrl.origin) {
        // same-origin placeholder; we keep no Referer by default for privacy
      }
    } catch {}
    // Never forward Referer/Origin/ETag/If-Modified-Since for privacy
    // Also avoid forwarding cookies unless enabled
    if (!securitySettings.cookiesEnabled) {
      // Drop cookies by not forwarding Cookie header
    }

    let resp: any
    for (let attempt = 0; attempt < Math.max(1, RETRIES); attempt++) {
      try {
        resp = await axios.get<ArrayBuffer>(targetUrl, {
          httpAgent: agent as any,
          httpsAgent: agent as any,
          headers: outboundHeaders,
          responseType: 'arraybuffer',
          timeout: TIMEOUT_MS,
          decompress: true,
          validateStatus: () => true,
        })
        break
      } catch (e) {
        if (attempt === Math.max(1, RETRIES) - 1) throw e
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)))
      }
    }

    // Clone headers, drop hop-by-hop and CSP
    const headers = new Headers()
    const contentType = resp.headers['content-type'] || 'application/octet-stream'
    const isHtml = contentType.includes('text/html')
    headers.set('Content-Type', contentType)
    headers.set('Cache-Control', 'no-store')
    headers.set('Referrer-Policy', 'no-referrer')
    headers.set('X-Frame-Options', 'SAMEORIGIN')
    headers.set('X-Content-Type-Options', 'nosniff')
    headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), payment=(), usb=(), midi=(), interest-cohort=(), browsing-topics=(), autoplay=(), storage-access=()')
    headers.set('Cross-Origin-Opener-Policy', 'same-origin')
    headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
    headers.delete('Set-Cookie')
    headers.delete('ETag')

    // Threat intelligence analysis (server-side)
    const analysis = analyzeThreatIntelligence(targetUrl, contentType, Buffer.from(resp.data))
    headers.set('X-Threat-Score', String(analysis.riskScore))
    headers.set('X-Threat-Category', analysis.category)

    // For HTML, rewrite subresource URLs and apply security
    if (isHtml) {
      const html = Buffer.from(resp.data).toString('utf-8')
      const rewritten = rewriteHtml(html, targetUrl, mode, securitySettings, { score: analysis.riskScore, category: analysis.category })
      return new NextResponse(rewritten, { status: resp.status, headers })
    }

    // Non-HTML: passthrough bytes
    return new NextResponse(Buffer.from(resp.data), { status: resp.status, headers })
  } catch (error: any) {
    const code = error?.code || error?.errno || null
    const upstreamStatus = error?.response?.status || null
    const upstreamData = error?.response?.data ? String(error.response.data).slice(0, 200) : null
    return NextResponse.json(
      { ok: false, error: error?.message || 'Proxy error', code, upstreamStatus, upstreamData },
      { status: 502 },
    )
  }
}

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const rawUrl = searchParams.get('url')
  if (!rawUrl) return NextResponse.json({ ok: false, error: 'Missing url' }, { status: 400 })

  let targetUrl: string
  try {
    const decodedUrl = decodeURIComponent(rawUrl)
    if (decodedUrl.includes('/search/redirect')) {
      const url = new URL(decodedUrl, 'https://ahmia.fi')
      const redirectUrl = url.searchParams.get('redirect_url')
      if (redirectUrl && redirectUrl.includes('.onion')) targetUrl = redirectUrl
      else return NextResponse.json({ ok: false, error: 'Invalid redirect URL' }, { status: 400 })
    } else {
      targetUrl = new URL(decodedUrl).toString()
    }
  } catch (error) {
    return NextResponse.json({ ok: false, error: 'Invalid url format' }, { status: 400 })
  }

  const mode = searchParams.get('mode') || 'direct'
  const forceTorOnly = process.env.FORCE_TOR_ONLY === '1' || process.env.FORCE_TOR_ONLY === 'true'
  const onionOnly = process.env.ONION_ONLY === '1' || process.env.ONION_ONLY === 'true'
  const socksUrl = mode === 'proxy' ? PROXY_SOCKS_URL : TOR_SOCKS_URL
  const agent = new SocksProxyAgent(socksUrl)

  try {
    if (onionOnly && !targetUrl.includes('.onion')) {
      return NextResponse.json({ ok: false, error: 'Non-onion destinations are blocked' }, { status: 400 })
    }

    const outboundHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; rv:115.0) Gecko/20100101 Firefox/115.0',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept': '*/*',
      'Connection': 'close',
      'Pragma': 'no-cache',
      'Cache-Control': 'no-cache',
      'DNT': '1',
    }

    // Read incoming body and content type
    const contentType = req.headers.get('content-type') || 'application/octet-stream'
    const bodyBuffer = Buffer.from(await req.arrayBuffer())
    outboundHeaders['Content-Type'] = contentType

    let resp: any
    for (let attempt = 0; attempt < Math.max(1, RETRIES); attempt++) {
      try {
        resp = await axios.post<ArrayBuffer>(targetUrl, bodyBuffer, {
          httpAgent: agent as any,
          httpsAgent: agent as any,
          headers: outboundHeaders,
          responseType: 'arraybuffer',
          timeout: TIMEOUT_MS,
          decompress: true,
          validateStatus: () => true,
          maxRedirects: 0,
        })
        break
      } catch (e) {
        if (attempt === Math.max(1, RETRIES) - 1) throw e
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)))
      }
    }

    const headers = new Headers()
    const respType = resp.headers['content-type'] || 'application/octet-stream'
    headers.set('Content-Type', respType)
    headers.set('Cache-Control', 'no-store')
    headers.set('Referrer-Policy', 'no-referrer')
    headers.set('X-Frame-Options', 'SAMEORIGIN')
    headers.delete('Set-Cookie')

    // TI analysis
    const analysis = analyzeThreatIntelligence(targetUrl, respType, Buffer.from(resp.data))
    headers.set('X-Threat-Score', String(analysis.riskScore))
    headers.set('X-Threat-Category', analysis.category)

    return new NextResponse(Buffer.from(resp.data), { status: resp.status, headers })
  } catch (error: any) {
    const code = error?.code || error?.errno || null
    const upstreamStatus = error?.response?.status || null
    const upstreamData = error?.response?.data ? String(error.response.data).slice(0, 200) : null
    return NextResponse.json({ ok: false, error: error?.message || 'Proxy error', code, upstreamStatus, upstreamData }, { status: 502 })
  }
}



