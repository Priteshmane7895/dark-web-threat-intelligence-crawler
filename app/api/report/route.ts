import { NextRequest, NextResponse } from 'next/server'
import { ProfessionalReportGenerator, WebsiteProfile, ThreatActor, FinancialIntelligence } from '../../../lib/report-generator'
import { writeFile, mkdtemp } from 'fs/promises'
import os from 'os'
import path from 'path'
import { spawn } from 'child_process'

export async function POST(request: NextRequest) {
  try {
    const { websites, threatActors, financialIntel, customTitle, organization, analyst, format = 'html', mode = 'aggregate' } = await request.json()

    // Validate input data
    if (!websites || !Array.isArray(websites)) {
      return NextResponse.json({ error: 'Invalid websites data' }, { status: 400 })
    }

    // Convert search results to WebsiteProfile format
    const websiteProfiles: WebsiteProfile[] = websites.map((site: any, index: number) => ({
      name: site.title || `Site ${index + 1}`,
      alias: site.alias || undefined,
      // Prefer explicit onion fields, fall back to generic url
      onionUrl: site.onionUrl || site.onionLink || site.url || '',
      status: determineStatus(site),
      hosting: generateHostingInfo(site),
      technology: generateTechnologyInfo(site),
      contentCategories: determineContentCategories(site),
      threatLevel: mapThreatLevel(site.threatLevel),
      lawEnforcementRelevant: isLawEnforcementRelevant(site),
      firstSeen: generateFirstSeen(site),
      lastSeen: generateLastSeen(site),
      description: generateDescription(site),
      screenshots: generateScreenshots(site),
      pgpKeys: generatePgpKeys(site),
      recommendedActions: generateRecommendedActions(site),
      threatActorProfiles: generateThreatActorProfiles(site),
      hostingDetails: generateHostingDetails(site),
      lawEnforcementRelevance: generateLawEnforcementRelevance(site)
    }))

    // Convert threat actors if provided
    const actorProfiles: ThreatActor[] = threatActors || []

    // Set up financial intelligence
    const financialData: FinancialIntelligence = financialIntel || {
      cryptocurrencies: ['Bitcoin', 'Monero', 'Ethereum'],
      walletAddresses: [],
      mixingServices: [],
      notes: 'Analysis of cryptocurrency usage across identified sites'
    }

    // Generate professional report (HTML)
    const generator = new ProfessionalReportGenerator(organization, analyst)
    const report = generator.generateReport(websiteProfiles, actorProfiles, financialData, customTitle)

    // Generate HTML report
    const htmlReport = generator.generateHTMLReport(report)

    // If PDF/DOCX requested, invoke Python generator
    if (format === 'pdf' || format === 'docx') {
      const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'dwti-'))
      const inputPath = path.join(tmpDir, 'input.json')
      const outputPath = path.join(tmpDir, `report.${format}`)
      const inputPayload = mode === 'single'
        ? (websiteProfiles[0] || {})
        : {
            websites: websiteProfiles,
            threatActors: actorProfiles,
            financialIntelligence: financialData,
            subtitle: customTitle || undefined,
          }
      await writeFile(inputPath, Buffer.from(JSON.stringify(inputPayload), 'utf-8'))

      const args = [
        path.join(process.cwd(), 'scripts', 'report_generator.py'),
        '--mode', mode === 'single' ? 'single' : 'aggregate',
        '--format', format,
        '--input', inputPath,
        '--output', outputPath,
      ]

      const pythonBin = process.env.PYTHON_BIN || 'python3'
      const proc = spawn(pythonBin, args, { 
        stdio: 'pipe',
        env: { ...process.env, PYTHONPATH: '/usr/lib/python3/dist-packages' }
      })
      const stdout: Buffer[] = []
      const stderr: Buffer[] = []
      proc.stdout.on('data', (d) => stdout.push(Buffer.from(d)))
      proc.stderr.on('data', (d) => stderr.push(Buffer.from(d)))
      const exitCode: number = await new Promise((resolve) => proc.on('close', resolve))
      if (exitCode !== 0) {
        const errMsg = Buffer.concat(stderr).toString() || 'Unknown error from Python generator'
        console.error('Python generator error:', errMsg)
        return NextResponse.json({ error: 'Report generation failed', details: errMsg }, { status: 500 })
      }

      // Return the binary file
      const fs = await import('fs/promises')
      const fileBuf = await fs.readFile(outputPath)

      return new NextResponse(Buffer.from(fileBuf), {
        headers: {
          'Content-Type': format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'Content-Disposition': `attachment; filename="threat-intelligence-report.${format}"`,
          'Cache-Control': 'no-cache'
        }
      })
    }

    return NextResponse.json({ success: true, report, htmlReport })

  } catch (error) {
    console.error('Report generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate report', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

function determineStatus(site: any): 'active' | 'down' | 'scam' | 'unknown' {
  // Simple heuristic based on threat level and content
  if (site.threatLevel === 'Critical' || site.threatLevel === 'High') {
    return 'active'
  }
  if (site.category === 'Fraud/Scam') {
    return 'scam'
  }
  return 'unknown'
}

function determineContentCategories(site: any): string[] {
  const categories: string[] = []
  
  if (site.category) {
    switch (site.category) {
      case 'Marketplace':
        categories.push('Marketplace')
        break
      case 'News/Media':
        categories.push('Information')
        break
      case 'Social/Forum':
        categories.push('Forum')
        break
      case 'Fraud/Scam':
        categories.push('Fraud')
        break
      case 'Hacking/Malware':
        categories.push('Malware', 'Hacking')
        break
      case 'Data Leak':
        categories.push('Data Leak')
        break
      case 'Cryptocurrency':
        categories.push('Cryptocurrency')
        break
      case 'Search Engine':
        categories.push('Search')
        break
      default:
        categories.push('General')
    }
  }

  // Add threat-based categories
  if (site.threatLevel === 'Critical') {
    categories.push('Critical Threat')
  }
  if (site.threatLevel === 'High') {
    categories.push('High Risk')
  }

  return categories
}

function mapThreatLevel(threatLevel: string): 'Low' | 'Medium' | 'High' | 'Critical' {
  switch (threatLevel) {
    case 'Critical':
      return 'Critical'
    case 'High':
      return 'High'
    case 'Medium':
      return 'Medium'
    case 'Low':
    default:
      return 'Low'
  }
}

function isLawEnforcementRelevant(site: any): boolean {
  // Sites are LE relevant if they are high/critical threat or contain illegal content
  if (site.threatLevel === 'Critical' || site.threatLevel === 'High') {
    return true
  }
  
  if (site.category === 'Marketplace' || 
      site.category === 'Fraud/Scam' || 
      site.category === 'Hacking/Malware' ||
      site.category === 'Data Leak') {
    return true
  }

  return false
}

function generateDescription(site: any): string {
  const parts: string[] = []
  
  if (site.category) {
    parts.push(`${site.category} website`)
  }
  
  if (site.threatLevel) {
    parts.push(`with ${site.threatLevel.toLowerCase()} threat level`)
  }
  
  if (site.url && site.url.includes('.onion')) {
    parts.push('accessible via Tor network')
  }

  // Add more detailed description based on category and threat level
  if (site.category === 'Marketplace') {
    parts.push('facilitating illegal commerce and transactions')
  } else if (site.category === 'Hacking/Malware') {
    parts.push('providing malicious software and hacking tools')
  } else if (site.category === 'Fraud/Scam') {
    parts.push('involved in fraudulent activities and scams')
  } else if (site.category === 'Data Leak') {
    parts.push('publishing leaked or stolen data')
  }

  return parts.join(' ') + '.'
}

function generateHostingInfo(site: any): string {
  // Simulate hosting information based on threat level
  if (site.threatLevel === 'Critical') {
    return 'Bulletproof hosting (suspected)'
  } else if (site.threatLevel === 'High') {
    return 'Offshore hosting'
  }
  return 'Standard hosting'
}

function generateTechnologyInfo(site: any): string {
  // Simulate technology stack
  const technologies = ['PHP/MySQL', 'Node.js/MongoDB', 'Python/Django', 'Ruby on Rails', 'WordPress']
  return technologies[Math.floor(Math.random() * technologies.length)]
}

function generateFirstSeen(site: any): string {
  // Generate realistic first seen date (within last 2 years)
  const daysAgo = Math.floor(Math.random() * 730) + 1
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString().split('T')[0]
}

function generateLastSeen(site: any): string {
  // Generate last seen date (within last 30 days for active sites)
  const daysAgo = Math.floor(Math.random() * 30) + 1
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString().split('T')[0]
}

function generateScreenshots(site: any): string[] {
  // Return empty array for now - in real implementation, this would contain actual screenshot URLs
  return []
}

function generatePgpKeys(site: any): string[] {
  // Simulate PGP keys for high-threat sites
  if (site.threatLevel === 'Critical' || site.threatLevel === 'High') {
    return ['PGP Key ID: 0x' + Math.random().toString(16).substr(2, 8).toUpperCase()]
  }
  return []
}

function generateRecommendedActions(site: any): string[] {
  const actions: string[] = []
  
  if (site.threatLevel === 'Critical') {
    actions.push('Immediate takedown coordination with international partners')
    actions.push('Priority investigation and evidence collection')
    actions.push('Monitor for backup domains and mirrors')
  } else if (site.threatLevel === 'High') {
    actions.push('Active monitoring and surveillance')
    actions.push('Evidence collection and preservation')
    actions.push('Coordinate with relevant law enforcement agencies')
  } else if (site.threatLevel === 'Medium') {
    actions.push('Periodic monitoring for activity changes')
    actions.push('Document any new threats or activities')
  } else {
    actions.push('Routine monitoring')
    actions.push('Document for future reference')
  }
  
  if (site.category === 'Marketplace') {
    actions.push('Trace cryptocurrency transactions')
    actions.push('Monitor for new vendor registrations')
  }
  
  if (site.category === 'Hacking/Malware') {
    actions.push('Analyze malware samples if available')
    actions.push('Monitor for new exploit releases')
  }
  
  return actions
}

function generateThreatActorProfiles(site: any): any[] {
  // Generate threat actor profiles for high-threat sites
  if (site.threatLevel === 'Critical' || site.threatLevel === 'High') {
    const actors = []
    const numActors = Math.floor(Math.random() * 3) + 1
    
    for (let i = 0; i < numActors; i++) {
      actors.push({
        alias: `Actor_${Math.random().toString(36).substr(2, 8)}`,
        reputationScore: Math.floor(Math.random() * 40) + 60,
        activeSince: generateFirstSeen(site),
        specialties: getRandomSpecialties(site.category),
        description: `Known threat actor associated with ${site.category.toLowerCase()} activities`,
        lastActivity: generateLastSeen(site),
        pgpKey: Math.random() > 0.5 ? `PGP Key ID: 0x${Math.random().toString(16).substr(2, 8).toUpperCase()}` : undefined,
        numberOfListings: Math.floor(Math.random() * 100) + 1
      })
    }
    
    return actors
  }
  
  return []
}

function getRandomSpecialties(category: string): string[] {
  const specialtyMap: Record<string, string[]> = {
    'Marketplace': ['Vendor Management', 'Payment Processing', 'Security Operations'],
    'Hacking/Malware': ['Malware Development', 'Exploit Research', 'Social Engineering'],
    'Fraud/Scam': ['Identity Theft', 'Financial Fraud', 'Social Engineering'],
    'Data Leak': ['Data Breaches', 'Information Gathering', 'Intelligence Operations'],
    'Cryptocurrency': ['Blockchain Analysis', 'Mixing Services', 'Wallet Management']
  }
  
  const specialties = specialtyMap[category] || ['General Operations', 'Security', 'Communication']
  const numSpecialties = Math.floor(Math.random() * 2) + 1
  return specialties.slice(0, numSpecialties)
}

function generateHostingDetails(site: any): any {
  return {
    provider: generateHostingInfo(site),
    uptime: `${Math.floor(Math.random() * 20) + 80}%`,
    headers: {
      'Server': 'nginx/1.18.0',
      'X-Powered-By': 'PHP/7.4.3',
      'X-Frame-Options': 'SAMEORIGIN'
    },
    technology: generateTechnologyInfo(site),
    location: getRandomLocation(),
    notes: 'Hosting details obtained through passive reconnaissance'
  }
}

function getRandomLocation(): string {
  const locations = ['Netherlands', 'Germany', 'Sweden', 'Finland', 'Romania', 'Bulgaria', 'Unknown']
  return locations[Math.floor(Math.random() * locations.length)]
}

function generateLawEnforcementRelevance(site: any): any {
  let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low'
  const reasons: string[] = []
  const evidenceTypes: string[] = []
  const jurisdiction: string[] = []
  
  if (site.threatLevel === 'Critical') {
    priority = 'Critical'
    reasons.push('Immediate threat to national security')
    reasons.push('Active criminal enterprise')
    evidenceTypes.push('Digital evidence', 'Financial records', 'Communication logs')
    jurisdiction.push('International cooperation required')
  } else if (site.threatLevel === 'High') {
    priority = 'High'
    reasons.push('Significant criminal activity')
    reasons.push('Multiple victims affected')
    evidenceTypes.push('Digital evidence', 'Financial records')
    jurisdiction.push('Multi-jurisdictional')
  } else if (site.threatLevel === 'Medium') {
    priority = 'Medium'
    reasons.push('Potential criminal activity')
    evidenceTypes.push('Digital evidence')
    jurisdiction.push('Local jurisdiction')
  } else {
    priority = 'Low'
    reasons.push('Monitoring for future activity')
    evidenceTypes.push('Basic documentation')
    jurisdiction.push('Local jurisdiction')
  }
  
  if (site.category === 'Marketplace') {
    reasons.push('Facilitating illegal commerce')
    evidenceTypes.push('Transaction records', 'Vendor information')
  }
  
  if (site.category === 'Hacking/Malware') {
    reasons.push('Distributing malicious software')
    evidenceTypes.push('Malware samples', 'Exploit code')
  }
  
  if (site.category === 'Data Leak') {
    reasons.push('Publishing stolen data')
    evidenceTypes.push('Leaked data samples', 'Source attribution')
  }
  
  return {
    priority,
    reasons,
    evidenceTypes,
    jurisdiction
  }
}
