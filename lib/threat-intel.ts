import * as cheerio from 'cheerio'

export interface ThreatIndicator {
  type: string
  value: string
  severity: 'low' | 'medium' | 'high' | 'critical'
}

export interface ThreatAnalysisResult {
  riskScore: number
  indicators: ThreatIndicator[]
  category: 'Safe' | 'Medium' | 'High' | 'Critical'
}

function scoreFromIndicators(indicators: ThreatIndicator[]): number {
  let score = 0
  for (const ind of indicators) {
    switch (ind.severity) {
      case 'low': score += 5; break
      case 'medium': score += 15; break
      case 'high': score += 30; break
      case 'critical': score += 50; break
    }
  }
  return Math.max(0, Math.min(100, score))
}

export function analyzeThreatIntelligence(targetUrl: string, contentType: string, bodyBuffer?: Buffer): ThreatAnalysisResult {
  const indicators: ThreatIndicator[] = []
  const urlLower = (targetUrl || '').toLowerCase()

  // URL-based hints
  if (urlLower.includes('.onion')) {
    indicators.push({ type: 'onion_service', value: targetUrl, severity: 'medium' })
  }
  if (/\b(card|cvv|dump|skimmer|fullz|track2|bin\s?list)\b/i.test(targetUrl)) {
    indicators.push({ type: 'potential_fraud_keyword', value: 'URL contains fraud keyword', severity: 'high' })
  }

  // HTML content analysis
  if ((contentType || '').includes('text/html') && bodyBuffer) {
    const html = bodyBuffer.toString('utf-8')
    const $ = cheerio.load(html)

    const title = ($('title').text() || '').toLowerCase()
    const metas = $('meta[name="keywords"], meta[name="description"]').map((_, el) => ($(el).attr('content') || '').toLowerCase()).get().join(' ')
    const headers = $('h1,h2,h3').map((_, el) => $(el).text().toLowerCase()).get().join(' ')
    const pageText = $('body').text().toLowerCase().replace(/\s+/g, ' ')
    const combined = `${title} ${metas} ${headers} ${pageText}`

    const criticalTerms = [
      'ransomware', 'zero day', '0day', 'exploit pack', 'botnet', 'ddos for hire', 'hitman', 'assassination', 'weapons for sale', 'child abuse material', 'cp ', 'csam'
    ]
    const highTerms = [
      'exploit', 'malware', 'keylogger', 'stealer', 'raccoon', 'azorult', 'carding', 'fullz', 'skimmer', 'phish', 'counterfeit', 'fake passport', 'guns for sale', 'drug', 'dark market', 'marketplace', 'mixing service', 'crypto mixer'
    ]
    const mediumTerms = [
      'leak', 'database dump', 'paste', 'forum', 'market rules', 'vendor ratings', 'escrow'
    ]

    if (criticalTerms.some(t => combined.includes(t))) {
      indicators.push({ type: 'critical_keywords', value: 'Critical terms detected', severity: 'critical' })
    }
    if (highTerms.some(t => combined.includes(t))) {
      indicators.push({ type: 'high_keywords', value: 'High-risk terms detected', severity: 'high' })
    }
    if (mediumTerms.some(t => combined.includes(t))) {
      indicators.push({ type: 'medium_keywords', value: 'Medium-risk terms detected', severity: 'medium' })
    }

    // Marketplace/form cues
    if ($('form input[type="password"]').length > 0 || $('form button:contains("login"), form input[value*="login"]').length > 0) {
      indicators.push({ type: 'auth_form', value: 'Login form present', severity: 'medium' })
    }
    if ($('a:contains("cart"), a:contains("checkout"), button:contains("add to cart")').length > 0) {
      indicators.push({ type: 'commerce_ui', value: 'Shopping UI hints', severity: 'high' })
    }

    // Crypto address patterns (BTC/Monero/Ethereum)
    const btcRe = /\b([13][a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[q|p][a-z0-9]{38,64})\b/g
    const xmrRe = /\b4[0-9AB][1-9A-HJ-NP-Za-km-z]{93}\b/g
    const ethRe = /\b0x[a-f0-9]{40}\b/g
    if (btcRe.test(combined)) indicators.push({ type: 'crypto_btc', value: 'BTC address detected', severity: 'medium' })
    if (xmrRe.test(combined)) indicators.push({ type: 'crypto_xmr', value: 'XMR address detected', severity: 'high' })
    if (ethRe.test(combined)) indicators.push({ type: 'crypto_eth', value: 'ETH address detected', severity: 'medium' })

    // Contact channels common on markets/scams
    if (/(telegram|tox|jabber|xmpp|icq|wickr|session)[:\s]/i.test(combined)) {
      indicators.push({ type: 'contact_channel', value: 'Off-platform contact channel', severity: 'medium' })
    }

    if ($('script[src*=".onion"]').length > 0) {
      indicators.push({ type: 'onion_subresource', value: 'Onion subresource loaded', severity: 'medium' })
    }
  }

  let riskScore = scoreFromIndicators(indicators)

  // Balancing
  if (indicators.some(i => i.type === 'commerce_ui' || i.type === 'high_keywords' || i.type === 'potential_fraud_keyword' || i.type.startsWith('crypto_'))) {
    riskScore = Math.max(riskScore, 65)
  }
  if (indicators.some(i => i.severity === 'critical' || i.type === 'critical_keywords')) {
    riskScore = Math.max(riskScore, 90)
  }

  let category: ThreatAnalysisResult['category'] = 'Safe'
  if (riskScore >= 90) category = 'Critical'
  else if (riskScore >= 65) category = 'High'
  else if (riskScore >= 40) category = 'Medium'

  return { riskScore, indicators, category }
}


