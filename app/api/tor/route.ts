export const runtime = 'nodejs'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import axios from 'axios'
import { SocksProxyAgent } from 'socks-proxy-agent'

// Env-configurable Tor SOCKS proxy (default 127.0.0.1:9050)
const TOR_SOCKS_URL = process.env.TOR_SOCKS_URL || 'socks5h://127.0.0.1:9050'
const PROXY_SOCKS_URL = process.env.PROXY_SOCKS_URL || process.env.TOR_SOCKS_URL || 'socks5h://127.0.0.1:9050'

export async function GET(req: NextRequest) {
  try {
    const urlObj = new URL(req.url)
    const mode = urlObj.searchParams.get('mode') || 'direct'
    const socksUrl = mode === 'proxy' ? PROXY_SOCKS_URL : TOR_SOCKS_URL
    const agent = new SocksProxyAgent(socksUrl)
    // First, verify Tor connectivity via Tor Project API
    const checkResp = await axios.get('https://check.torproject.org/api/ip', {
      httpAgent: agent as any,
      httpsAgent: agent as any,
      timeout: 15000,
      validateStatus: () => true,
    })

    if (checkResp.status < 200 || checkResp.status >= 300) {
      return NextResponse.json(
        { ok: false, error: `Tor check failed: ${checkResp.status}` },
        { status: 502 },
      )
    }

    const isTor = Boolean((checkResp.data && (checkResp.data.IsTor ?? checkResp.data.istore ?? checkResp.data.is_tor)) || false)
    const torIp = checkResp.data?.IP || checkResp.data?.ip || null

    if (!isTor || !torIp) {
      return NextResponse.json(
        { ok: false, isTor: false, ip: torIp },
        { status: 200 },
      )
    }

    // Optionally enrich with location via ipinfo
    const ipinfoResp = await axios.get('https://ipinfo.io/json', {
      httpAgent: agent as any,
      httpsAgent: agent as any,
      timeout: 15000,
      validateStatus: () => true,
    })

    const ipInfo = ipinfoResp.status >= 200 && ipinfoResp.status < 300 ? ipinfoResp.data : null

    return NextResponse.json({ ok: true, isTor: true, ip: torIp, mode, socksUrlUsed: socksUrl, ipInfo })
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || 'Unknown error' },
      { status: 500 },
    )
  }
}


