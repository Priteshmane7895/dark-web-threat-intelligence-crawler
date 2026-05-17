import { ThreatAnalysisResult } from './threat-intel'

export interface WebsiteProfile {
  name: string
  alias?: string
  onionUrl: string
  status: 'active' | 'down' | 'scam' | 'unknown'
  hosting?: string
  technology?: string
  contentCategories: string[]
  threatLevel: 'Low' | 'Medium' | 'High' | 'Critical'
  lawEnforcementRelevant: boolean
  firstSeen: string
  lastSeen: string
  description: string
  screenshots?: string[]
  pgpKeys?: string[]
  recommendedActions?: string[]
  threatActorProfiles?: ThreatActorProfile[]
  hostingDetails?: HostingDetails
  lawEnforcementRelevance?: LawEnforcementRelevance
}

export interface ThreatActorProfile {
  alias: string
  reputationScore: number
  activeSince: string
  specialties: string[]
  description: string
  lastActivity: string
  pgpKey?: string
  numberOfListings?: number
}

export interface HostingDetails {
  provider?: string
  uptime?: string
  headers?: Record<string, string>
  technology?: string
  location?: string
  notes?: string
}

export interface LawEnforcementRelevance {
  priority: 'Low' | 'Medium' | 'High' | 'Critical'
  reasons: string[]
  recommendedActions: string[]
  evidenceTypes: string[]
  jurisdiction?: string[]
}

export interface ThreatActor {
  alias: string
  reputationScore: number
  activeSince: string
  numberOfListings: number
  pgpKey?: string
  specialties: string[]
  lastActivity: string
  description: string
}

export interface FinancialIntelligence {
  cryptocurrencies: string[]
  walletAddresses: string[]
  transactionVolume?: string
  mixingServices: string[]
  notes: string
}

export interface DarkWebReport {
  reportId: string
  title: string
  subtitle: string
  generatedDate: string
  classification: 'Confidential' | 'Secret' | 'Top Secret'
  organization: string
  analyst: string
  executiveSummary: string
  keyFindings: string[]
  methodology: string
  scope: string
  websites: WebsiteProfile[]
  threatActors: ThreatActor[]
  financialIntelligence: FinancialIntelligence
  riskAssessment: {
    nationalSecurityImpact: string
    organizedCrimeInvolvement: string
    cybercrimeIndicators: string[]
  }
  recommendations: {
    monitoringStrategies: string[]
    takedownSuggestions: string[]
    infiltrationApproaches: string[]
    evidencePreservation: string[]
  }
  appendices: {
    glossary: Record<string, string>
    references: string[]
    methodology: string
  }
}

export class ProfessionalReportGenerator {
  private organization: string
  private analyst: string

  constructor(organization: string = 'GH Raisoni College of Engineering and Management, Pune', analyst: string = 'Senior Analyst') {
    this.organization = organization
    this.analyst = analyst
  }

  generateReport(
    websites: WebsiteProfile[],
    threatActors: ThreatActor[],
    financialIntel: FinancialIntelligence,
    customTitle?: string
  ): DarkWebReport {
    const reportId = `CTI-${Date.now()}`
    const generatedDate = new Date().toISOString().split('T')[0]
    
    // Keep only Critical and High; sort with Critical first
    const filteredWebsites = (websites || [])
      .filter(w => w && (w.threatLevel === 'Critical' || w.threatLevel === 'High'))
      .sort((a, b) => (a.threatLevel === 'Critical' ? 0 : 1) - (b.threatLevel === 'Critical' ? 0 : 1))
    
    const criticalSites = filteredWebsites.filter(w => w.threatLevel === 'Critical').length
    const highRiskSites = filteredWebsites.filter(w => w.threatLevel === 'High').length
    const activeMarkets = filteredWebsites.filter(w => w.contentCategories.includes('Marketplace')).length
    
    const executiveSummary = this.generateExecutiveSummary(filteredWebsites, threatActors, criticalSites, highRiskSites, activeMarkets)
    const keyFindings = this.extractKeyFindings(filteredWebsites, threatActors) || []
    
    return {
      reportId,
      title: customTitle || 'Dark Web Threat Intelligence Crawler Report',
      subtitle: 'Automated Dark Web Monitoring and Cyber Threat Analysis for Law Enforcement Use',
      generatedDate,
      classification: 'Confidential',
      organization: this.organization,
      analyst: this.analyst,
      executiveSummary,
      keyFindings,
      methodology: this.getMethodology(),
      scope: this.getScope(),
      websites: filteredWebsites,
      threatActors,
      financialIntelligence: financialIntel,
      riskAssessment: this.generateRiskAssessment(filteredWebsites, threatActors),
      recommendations: this.generateRecommendations(filteredWebsites, threatActors),
      appendices: this.getAppendicesData()
    }
  }

  private generateExecutiveSummary(
    websites: WebsiteProfile[],
    threatActors: ThreatActor[],
    criticalSites: number,
    highRiskSites: number,
    activeMarkets: number
  ): string {
    const totalSites = websites.length
    const activeSites = websites.filter(w => w.status === 'active').length
    const leRelevant = websites.filter(w => w.lawEnforcementRelevant).length
    
    return `This comprehensive threat intelligence report analyzes ${totalSites} identified dark web entities, 
    including ${activeMarkets} active marketplaces and ${threatActors.length} threat actors. 
    Critical findings include ${criticalSites} critical threat sites and ${highRiskSites} high-risk entities. 
    ${leRelevant} sites have been identified as law enforcement relevant, requiring immediate attention. 
    The analysis reveals significant activity in cryptocurrency-based transactions, with multiple threat actors 
    operating sophisticated criminal enterprises. Immediate action is recommended for ${criticalSites} critical 
    threats that pose immediate risk to national security and public safety.`
  }

  private extractKeyFindings(websites: WebsiteProfile[], threatActors: ThreatActor[]): string[] {
    const findings: string[] = []
    
    const criticalSites = websites.filter(w => w.threatLevel === 'Critical')
    if (criticalSites.length > 0) {
      findings.push(`${criticalSites.length} critical threat sites identified requiring immediate law enforcement action`)
    }
    
    const activeMarkets = websites.filter(w => w.contentCategories.includes('Marketplace') && w.status === 'active')
    if (activeMarkets.length > 0) {
      findings.push(`${activeMarkets.length} active darknet marketplaces facilitating illegal commerce`)
    }
    
    const ransomwareSites = websites.filter(w => w.contentCategories.includes('Ransomware'))
    if (ransomwareSites.length > 0) {
      findings.push(`${ransomwareSites.length} ransomware leak sites actively publishing victim data`)
    }
    
    const highValueActors = threatActors.filter(a => a.reputationScore > 80)
    if (highValueActors.length > 0) {
      findings.push(`${highValueActors.length} high-value threat actors with significant criminal influence`)
    }
    
    const cryptoActivity = websites.filter(w => w.contentCategories.includes('Cryptocurrency'))
    if (cryptoActivity.length > 0) {
      findings.push(`Extensive cryptocurrency activity across ${cryptoActivity.length} sites requiring financial intelligence analysis`)
    }
    
    return findings
  }

  private getMethodology(): string {
    return `This report was generated using automated dark web crawling, Tor network analysis, 
    and open source intelligence (OSINT) collection methods. The analysis includes:
    • Automated Tor network scanning and onion service discovery
    • Content analysis using natural language processing and keyword matching
    • Threat intelligence correlation and pattern recognition
    • Manual verification of critical findings
    • Cross-referencing with known threat actor databases
    • Financial intelligence analysis of cryptocurrency transactions`
  }

  private getScope(): string {
    return `Analysis period: Last 30 days
    Geographic scope: Global
    Network scope: Tor network (.onion services)
    Content categories: Marketplaces, forums, ransomware sites, carding shops, 
    cryptocurrency services, and threat actor communications
    Classification: Confidential - Law Enforcement Use Only`
  }

  private generateRiskAssessment(websites: WebsiteProfile[], threatActors: ThreatActor[]): {
    nationalSecurityImpact: string
    organizedCrimeInvolvement: string
    cybercrimeIndicators: string[]
  } {
    const criticalSites = websites.filter(w => w.threatLevel === 'Critical')
    const highRiskSites = websites.filter(w => w.threatLevel === 'High')
    const marketSites = websites.filter(w => w.contentCategories.includes('Marketplace'))
    
    let nationalSecurityImpact = 'LOW'
    if (criticalSites.length > 5) nationalSecurityImpact = 'HIGH'
    else if (criticalSites.length > 2) nationalSecurityImpact = 'MEDIUM'
    
    let organizedCrimeInvolvement = 'LOW'
    if (marketSites.length > 10) organizedCrimeInvolvement = 'HIGH'
    else if (marketSites.length > 5) organizedCrimeInvolvement = 'MEDIUM'
    
    const indicators: string[] = []
    if (criticalSites.length > 0) indicators.push('Critical threat sites identified')
    if (marketSites.length > 5) indicators.push('Multiple active marketplaces')
    if (threatActors.length > 20) indicators.push('Large number of active threat actors')
    if (websites.some(w => w.contentCategories.includes('Weapons'))) indicators.push('Weapons trafficking detected')
    if (websites.some(w => w.contentCategories.includes('Ransomware'))) indicators.push('Ransomware operations active')
    
    return {
      nationalSecurityImpact: `${nationalSecurityImpact} - ${criticalSites.length} critical sites, ${highRiskSites.length} high-risk sites`,
      organizedCrimeInvolvement: `${organizedCrimeInvolvement} - ${marketSites.length} marketplaces, ${threatActors.length} threat actors`,
      cybercrimeIndicators: indicators
    }
  }

  private generateRecommendations(websites: WebsiteProfile[], threatActors: ThreatActor[]): {
    monitoringStrategies: string[]
    takedownSuggestions: string[]
    infiltrationApproaches: string[]
    evidencePreservation: string[]
  } {
    const criticalSites = websites.filter(w => w.threatLevel === 'Critical')
    const activeMarkets = websites.filter(w => w.contentCategories.includes('Marketplace') && w.status === 'active')
    
    return {
      monitoringStrategies: [
        'Implement continuous monitoring of critical threat sites',
        'Establish automated alerts for new threat actor registrations',
        'Monitor cryptocurrency transactions for suspicious patterns',
        'Track PGP key changes and communication patterns',
        'Maintain surveillance of high-value threat actors'
      ],
      takedownSuggestions: [
        `Prioritize takedown of ${criticalSites.length} critical threat sites`,
        'Coordinate with international law enforcement for cross-border operations',
        'Target hosting infrastructure and payment processors',
        'Disrupt cryptocurrency mixing services',
        'Implement coordinated takedown of multiple marketplaces'
      ],
      infiltrationApproaches: [
        'Develop undercover personas for marketplace infiltration',
        'Establish monitoring of threat actor communications',
        'Create honeypot operations to gather intelligence',
        'Leverage existing informant networks',
        'Use technical surveillance for evidence collection'
      ],
      evidencePreservation: [
        'Implement automated evidence collection systems',
        'Maintain chain of custody for all digital evidence',
        'Preserve cryptocurrency transaction records',
        'Document all threat actor communications',
        'Create forensic images of critical systems'
      ]
    }
  }

  private getAppendicesData(): {
    glossary: Record<string, string>
    references: string[]
    methodology: string
  } {
    return {
      glossary: {
        'Tor': 'The Onion Router - anonymity network for secure communication',
        'Onion Service': 'Hidden service accessible only through Tor network',
        'PGP': 'Pretty Good Privacy - encryption standard for secure communication',
        'Monero': 'Privacy-focused cryptocurrency with enhanced anonymity',
        'Bitcoin': 'Cryptocurrency commonly used in dark web transactions',
        'OPSEC': 'Operational Security - practices to maintain anonymity',
        'Carding': 'Credit card fraud and identity theft activities',
        'Ransomware': 'Malware that encrypts data and demands payment',
        'Marketplace': 'Dark web platform for illegal goods and services',
        'Mixing Service': 'Service to obscure cryptocurrency transaction trails'
      },
      references: [
        'Tor Project - https://www.torproject.org',
        'FBI Internet Crime Complaint Center',
        'Europol Dark Web Intelligence',
        'CISA Cybersecurity Advisories',
        'Open Source Intelligence (OSINT) Tools',
        'Cryptocurrency Analysis Platforms',
        'Threat Intelligence Feeds'
      ],
      methodology: 'Automated dark web crawling, content analysis, threat intelligence correlation, and manual verification processes'
    }
  }

  // Generate HTML report for display
  generateHTMLReport(report: DarkWebReport): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${report.title}</title>
    <style>
        ${this.getReportStyles()}
    </style>
</head>
<body>
    <div class="report-container">
        ${this.generateFrontPage(report)}
        ${this.generateExecutiveSummary(report)}
        ${this.generateTableOfContents(report)}
        ${this.generateMainSections(report)}
        ${this.generateAppendicesSection(report)}
    </div>
</body>
</html>`
  }

  private getReportStyles(): string {
    return `
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Poppins', 'Roboto', 'Open Sans', 'Arial', sans-serif; 
          background: white; 
          color: #1a1a1a; 
          line-height: 1.6;
        }
        .report-container { 
          width: 100%;
          max-width: 100%;
          margin: 0 auto; 
          padding: 0.5in; 
          background: white;
        }
        .cover-banner { display:none; }
        .front-page { 
          text-align: center; 
          page-break-after: always; 
          position: relative; 
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
          min-height: 11in;
          height: 11in;
          width: 8.5in;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 1in;
          margin: 0 auto;
          box-sizing: border-box;
        }
        .cover-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 100%;
          max-width: 600px;
        }
        .cover-header {
          margin-bottom: 2rem;
        }
        .report-title { 
          font-family: 'Arial', 'Helvetica', sans-serif; 
          font-size: 28px; 
          font-weight: 800; 
          color: #6a0dad; 
          margin-bottom: 15px; 
          text-transform: uppercase;
          letter-spacing: 1.5px;
          line-height: 1.2;
        }
        .report-subtitle { 
          font-family: 'Arial', 'Helvetica', sans-serif;
          font-style: italic;
          font-size: 16px; 
          color: #6b7280; 
          margin-bottom: 40px; 
          font-weight: 400;
          line-height: 1.4;
        }
        .divider-line {
          width: 240px;
          height: 2px;
          background: #c0c0c0;
          margin: 0 auto 40px auto;
          border-radius: 2px;
        }
        .institutional-info {
          background: rgba(76, 29, 149, 0.05);
          border: 2px solid #4c1d95;
          border-radius: 8px;
          padding: 25px;
          margin: 30px 0;
          text-align: left;
          max-width: 500px;
          margin-left: auto;
          margin-right: auto;
        }
        .institutional-info h3 {
          color: #6a0dad;
          font-family: 'Arial', 'Helvetica', sans-serif;
          font-size: 18px; 
          font-weight: 700;
          margin-bottom: 15px;
          text-align: center;
        }
        .institutional-info p {
          margin: 6px 0;
          font-family: 'Arial', 'Helvetica', sans-serif;
          font-size: 14px;
          color: #374151;
          line-height: 1.4;
        }
        .institutional-info strong {
          color: #6a0dad;
          font-weight: 600;
        }
        .cyber-graphic {
          margin: 30px 0;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 150px;
        }
        .cyber-shield {
          width: 100px;
          height: 100px;
          background: linear-gradient(135deg, #6a0dad, #9d4edd);
          border-radius: 50%;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 16px rgba(106, 13, 173, 0.3);
        }
        .cyber-shield::before {
          content: '';
          position: absolute;
          width: 80px;
          height: 80px;
          border: 2px solid #ffffff;
          border-radius: 50%;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        }
        .cyber-shield::after {
          content: '🛡️';
          font-size: 32px;
          color: white;
          z-index: 1;
        }
        .network-nodes {
          position: absolute;
          width: 180px;
          height: 180px;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        }
        .node {
          position: absolute;
          width: 6px;
          height: 6px;
          background: #9d4edd;
          border-radius: 50%;
        }
        .node:nth-child(1) { top: 15px; left: 45px; }
        .node:nth-child(2) { top: 45px; right: 25px; }
        .node:nth-child(3) { bottom: 35px; left: 25px; }
        .node:nth-child(4) { bottom: 55px; right: 45px; }
        .node:nth-child(5) { top: 90px; left: 90px; }
        .report-id {
          position: absolute;
          bottom: 60px;
          right: 40px;
          background: #1f2937;
          color: #f9fafb;
          padding: 8px 16px;
          border-radius: 6px;
          font-family: 'Courier New', monospace;
          font-size: 12px;
          font-weight: 600;
          border: 1px solid #374151;
        }
        .confidential-footer { 
          position: absolute; 
          bottom: 0; 
          left: 0; 
          right: 0; 
          background: linear-gradient(90deg, #1f2937, #374151, #1f2937); 
          color: #f9fafb; 
          text-align: center; 
          padding: 10px; 
          font-size: 11px; 
          font-weight: 500;
          border-top: 2px solid #4c1d95;
          font-family: 'Arial', 'Helvetica', sans-serif;
        }
        .classification { 
          position: absolute; 
          top: 20px; 
          right: 20px; 
          background: linear-gradient(135deg, #dc2626, #ef4444); 
          color: white; 
          padding: 8px 16px; 
          font-weight: 700; 
          border-radius: 6px;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 1px;
          font-family: 'Arial', 'Helvetica', sans-serif;
        }
        .organization-logo { 
          position: absolute; 
          top: 20px; 
          left: 20px; 
          width: 80px; 
          height: 80px; 
          background: linear-gradient(135deg, #6a0dad, #9d4edd); 
          border-radius: 8px; 
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 20px;
          font-weight: bold;
          font-family: 'Arial', 'Helvetica', sans-serif;
        }
        .executive-summary { page-break-after: always; }
        .section { 
          margin-bottom: 30px; 
          background: white;
          padding: 20px;
          border-radius: 8px;
        }
        .section-title { 
          font-family: 'Montserrat', 'Arial', sans-serif; 
          font-size: 20px; 
          font-weight: bold; 
          color: #1e3a8a; 
          margin-bottom: 15px; 
          border-bottom: 2px solid #1e3a8a; 
          padding-bottom: 5px; 
        }
        .subsection-title { 
          font-size: 16px; 
          font-weight: bold; 
          color: #374151; 
          margin-bottom: 10px; 
        }
        .threat-level-critical { 
          background: #dc2626; 
          color: white; 
          padding: 4px 8px; 
          border-radius: 4px; 
          font-weight: bold; 
        }
        .threat-level-high { 
          background: #ea580c; 
          color: white; 
          padding: 4px 8px; 
          border-radius: 4px; 
          font-weight: bold; 
        }
        .threat-level-medium { 
          background: #d97706; 
          color: white; 
          padding: 4px 8px; 
          border-radius: 4px; 
          font-weight: bold; 
        }
        .threat-level-low { 
          background: #16a34a; 
          color: white; 
          padding: 4px 8px; 
          border-radius: 4px; 
          font-weight: bold; 
        }
        .website-table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-bottom: 20px; 
          background: white;
        }
        .website-table th { 
          background: #1e3a8a; 
          color: white; 
          padding: 12px; 
          text-align: left; 
        }
        .website-table td { 
          padding: 12px; 
          border: 1px solid #d1d5db; 
          background: white;
          vertical-align: top;
          word-break: break-word;
          overflow-wrap: anywhere;
          white-space: normal;
        }
        .website-table tr:nth-child(even) td { 
          background: #f9fafb; 
        }
        .onion-url { 
          color: #2563eb; 
          text-decoration: none; 
          font-family: monospace; 
          font-size: 12px;
          word-break: break-all;
          overflow-wrap: anywhere;
          white-space: normal;
          display: inline;
        }
        .onion-url:hover { 
          text-decoration: underline; 
        }
        .key-findings { 
          background: #fef3c7; 
          border-left: 4px solid #f59e0b; 
          padding: 15px; 
          margin: 15px 0; 
          border-radius: 4px;
        }
        .key-findings ul { margin-left: 20px; }
        /* Ensure bullets (dots) are indented from the left edge so they don't touch page border */
        .section ul,
        .le-relevance ul,
        .key-findings ul,
        #recommendations ul,
        #risk-assessment ul {
          padding-left: 24px;
          margin-left: 8px;
          list-style-position: outside;
        }
        .confidential-footer { 
          position: fixed; 
          bottom: 0; 
          left: 0; 
          right: 0; 
          background: #dc2626; 
          color: white; 
          text-align: center; 
          padding: 4px; 
          font-size: 10px; 
        }
        .page-break { page-break-before: always; }
        .toc { margin-bottom: 30px; }
        .toc ol { 
          list-style: decimal; 
          padding-left: 28px; 
          margin-left: 8px;
          list-style-position: outside;
        }
        .toc li { margin: 5px 0; }
        .toc a { 
          color: #1e3a8a; 
          text-decoration: none; 
        }
        .toc a:hover { text-decoration: underline; }
        .methodology-list {
          padding-left: 24px;
          margin-left: 8px;
          list-style-position: outside;
        }
        .case-file { 
          background: white;
          border: 2px solid #1e3a8a;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
        }
        .case-file-header {
          background: #1e3a8a;
          color: white;
          padding: 10px;
          margin: -20px -20px 20px -20px;
          border-radius: 6px 6px 0 0;
        }
        .screenshot-placeholder {
          background: #f3f4f6;
          border: 2px dashed #d1d5db;
          padding: 40px;
          text-align: center;
          color: #6b7280;
          border-radius: 8px;
          margin: 10px 0;
        }
        .threat-actor-profile {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 15px;
          margin: 10px 0;
        }
        .hosting-details {
          background: #f0f9ff;
          border: 1px solid #bae6fd;
          border-radius: 8px;
          padding: 15px;
          margin: 10px 0;
        }
        .le-relevance {
          background: #fef2f2;
          border: 1px solid #fecaca;
          border-radius: 8px;
          padding: 15px;
          margin: 10px 0;
        }
        
        /* PDF-specific print styles */
        @media print {
          .front-page {
            page-break-after: always;
            page-break-inside: avoid;
            height: 11in !important;
            width: 8.5in !important;
            margin: 0 !important;
            padding: 1in !important;
            background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%) !important;
          }
          .report-title {
            font-size: 24px !important;
            line-height: 1.1 !important;
            margin-bottom: 10px !important;
          }
          .report-subtitle {
            font-size: 14px !important;
            margin-bottom: 30px !important;
          }
          .institutional-info {
            margin: 20px 0 !important;
            padding: 20px !important;
          }
          .institutional-info h3 {
            font-size: 16px !important;
          }
          .institutional-info p {
            font-size: 12px !important;
            margin: 4px 0 !important;
          }
          .cyber-graphic {
            margin: 20px 0 !important;
            height: 120px !important;
          }
          .cyber-shield {
            width: 80px !important;
            height: 80px !important;
          }
          .cyber-shield::after {
            font-size: 24px !important;
          }
          .network-nodes {
            width: 140px !important;
            height: 140px !important;
          }
          .node {
            width: 4px !important;
            height: 4px !important;
          }
          .report-id {
            bottom: 50px !important;
            right: 30px !important;
            font-size: 10px !important;
            padding: 6px 12px !important;
          }
          .confidential-footer {
            font-size: 10px !important;
            padding: 8px !important;
          }
          .classification {
            top: 15px !important;
            right: 15px !important;
            font-size: 10px !important;
            padding: 6px 12px !important;
          }
          .organization-logo {
            top: 15px !important;
            left: 15px !important;
            width: 60px !important;
            height: 60px !important;
            font-size: 16px !important;
          }
        }
    `
  }

  private generateFrontPage(report: DarkWebReport): string {
    return `
    <div class="front-page">
        <div class="cover-banner">
            <div class="banner-left">Cyber Intelligence Division</div>
            <div class="banner-right">CONFIDENTIAL</div>
        </div>
        <div class="organization-logo">GH</div>
        <div class="classification">${report.classification}</div>
        
        <div class="cover-content">
            <div class="cover-header">
                <h1 class="report-title">DARK WEB THREAT INTELLIGENCE CRAWLER REPORT</h1>
                <h2 class="report-subtitle">Automated Dark Web Monitoring and Cyber Threat Analysis for Law Enforcement Use</h2>
                <div class="divider-line"></div>
            </div>
            
            <div class="institutional-info">
                <table>
                    <tr>
                        <th>Prepared by</th>
                        <td>GH Raisoni College of Engineering and Management, Pune</td>
                    </tr>
                    <tr>
                        <th>Under Guidance of</th>
                        <td>Mrs. Rupali Parte</td>
                    </tr>
                    <tr>
                        <th>Developed by</th>
                        <td>Pritesh Mane, Krushna Wanave, Atharv Meher</td>
                    </tr>
                </table>
            </div>
            
            <div class="cyber-graphic">
                <div class="cyber-shield">
                    <div class="network-nodes">
                        <div class="node"></div>
                        <div class="node"></div>
                        <div class="node"></div>
                        <div class="node"></div>
                        <div class="node"></div>
                    </div>
                </div>
            </div>
            
            <div class="footer-divider"></div>
            <div class="footer">
                <div class="footer-left">This document contains confidential cyber intelligence information intended solely for authorized law enforcement and cybersecurity professionals.</div>
                <div class="footer-right">Report ID: DW-TIC/2025/INTEL-01</div>
            </div>
        </div>
    </div>`
  }

  private generateExecutiveSummary(report: DarkWebReport): string {
    return `
    <div class="executive-summary">
        <h2 class="section-title">Executive Summary</h2>
        <p>${report.executiveSummary}</p>
        <div class="key-findings">
            <h3 class="subsection-title">Key Findings</h3>
            <ul>
                ${(report.keyFindings || []).map(finding => `<li>${finding}</li>`).join('')}
            </ul>
        </div>
    </div>`
  }

  private generateTableOfContents(report: DarkWebReport): string {
    return `
    <div class="toc">
        <h2 class="section-title">Table of Contents</h2>
        <ol>
            <li><a href="#introduction">Introduction</a></li>
            <li><a href="#methodology">Methodology</a></li>
            <li><a href="#scope">Scope</a></li>
            <li><a href="#landscape">Dark Web Landscape Overview</a></li>
            <li><a href="#websites">Identified Websites</a></li>
            <li><a href="#threat-actors">Threat Actor Profiles</a></li>
            <li><a href="#financial">Financial Intelligence</a></li>
            <li><a href="#risk-assessment">Risk & Impact Assessment</a></li>
            <li><a href="#recommendations">Recommendations for Law Enforcement</a></li>
            <li><a href="#appendices">Appendices</a></li>
        </ol>
    </div>`
  }

  private generateMainSections(report: DarkWebReport): string {
    return `
    <div class="page-break"></div>
    <div id="introduction" class="section">
        <h2 class="section-title">1. Introduction</h2>
        <p>This report provides comprehensive threat intelligence analysis of dark web activities, 
        focusing on marketplaces, forums, and threat actors operating within the Tor network. 
        The analysis aims to support law enforcement operations and enhance cybersecurity posture.</p>
    </div>

    <div id="methodology" class="section">
        <h2 class="section-title">2. Methodology</h2>
        ${this.renderMethodology(report.methodology)}
    </div>

    <div id="scope" class="section">
        <h2 class="section-title">3. Scope</h2>
        <p>${report.scope}</p>
    </div>

    <div id="landscape" class="section">
        <h2 class="section-title">4. Dark Web Landscape Overview</h2>
        <p>The dark web landscape continues to evolve with ${report.websites.length} identified entities 
        across multiple categories including marketplaces, forums, ransomware sites, and specialized services.</p>
    </div>

    <div id="websites" class="section">
        <h2 class="section-title">5. Identified Websites</h2>
        <table class="website-table">
            <thead>
                <tr>
                    <th>#</th>
                    <th>Name/Alias</th>
                    <th>Onion URL</th>
                    <th>Status</th>
                    <th>Categories</th>
                    <th>Threat Level</th>
                    <th>LE Relevant</th>
                    <th>First Seen</th>
                    <th>Last Active</th>
                </tr>
            </thead>
            <tbody>
                ${(report.websites || []).map((site, idx) => `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${site.name} ${site.alias ? `(${site.alias})` : ''}</td>
                    <td><a href="${site.onionUrl || (site as any).url || '#'}" class="onion-url" target="_blank">${site.onionUrl || (site as any).url || 'N/A'}</a></td>
                    <td>${site.status}</td>
                    <td>${site.contentCategories.join(', ')}</td>
                    <td><span class="threat-level-${site.threatLevel.toLowerCase()}">${site.threatLevel}</span></td>
                    <td>${site.lawEnforcementRelevant ? 'Yes' : 'No'}</td>
                    <td>${site.firstSeen}</td>
                    <td>${site.lastSeen}</td>
                </tr>
                `).join('')}
            </tbody>
        </table>
        
        ${(report.websites || []).map((site, idx) => `
        <div class="case-file">
            <div class="case-file-header">
                <h3>Case File ${idx + 1}: ${site.name}</h3>
            </div>
            
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <h4 class="subsection-title">Basic Information</h4>
                    <p><strong>Onion URL:</strong> <a href="${site.onionUrl || (site as any).url || '#'}" class="onion-url" target="_blank">${site.onionUrl || (site as any).url || 'N/A'}</a></p>
                    <p><strong>Category:</strong> ${site.contentCategories.join(', ')}</p>
                    <p><strong>Threat Level:</strong> <span class="threat-level-${site.threatLevel.toLowerCase()}">${site.threatLevel}</span></p>
                    <p><strong>Status:</strong> ${site.status}</p>
                    <p><strong>Description:</strong> ${site.description}</p>
                </div>
                <div>
                    <h4 class="subsection-title">Timeline</h4>
                    <p><strong>First Seen:</strong> ${site.firstSeen}</p>
                    <p><strong>Last Active:</strong> ${site.lastSeen}</p>
                    <p><strong>Hosting:</strong> ${site.hosting || 'Unknown'}</p>
                    <p><strong>Technology:</strong> ${site.technology || 'Unknown'}</p>
                </div>
            </div>
            
            ${site.hostingDetails ? `
            <div class="hosting-details">
                <h4 class="subsection-title">Hosting Details</h4>
                <p><strong>Provider:</strong> ${site.hostingDetails.provider || 'Unknown'}</p>
                <p><strong>Uptime:</strong> ${site.hostingDetails.uptime || 'Unknown'}</p>
                <p><strong>Location:</strong> ${site.hostingDetails.location || 'Unknown'}</p>
                <p><strong>Notes:</strong> ${site.hostingDetails.notes || 'None'}</p>
            </div>
            ` : ''}
            
            ${site.threatActorProfiles && site.threatActorProfiles.length > 0 ? `
            <div>
                <h4 class="subsection-title">Threat Actor Profiles</h4>
                ${site.threatActorProfiles.map(actor => `
                <div class="threat-actor-profile">
                    <p><strong>Alias:</strong> ${actor.alias}</p>
                    <p><strong>Reputation Score:</strong> ${actor.reputationScore}/100</p>
                    <p><strong>Active Since:</strong> ${actor.activeSince}</p>
                    <p><strong>Specialties:</strong> ${actor.specialties.join(', ')}</p>
                    <p><strong>Description:</strong> ${actor.description}</p>
                </div>
                `).join('')}
            </div>
            ` : ''}
            
            ${site.screenshots && site.screenshots.length > 0 ? `
            <div>
                <h4 class="subsection-title">Screenshots</h4>
                ${site.screenshots.map(screenshot => `
                <img src="${screenshot}" alt="Screenshot" style="max-width: 100%; height: auto; margin: 10px 0; border: 1px solid #d1d5db; border-radius: 4px;" />
                `).join('')}
            </div>
            ` : `
            <div class="screenshot-placeholder">
                <p>Screenshots not available</p>
            </div>
            `}
            
            ${site.lawEnforcementRelevance ? `
            <div class="le-relevance">
                <h4 class="subsection-title">Law Enforcement Relevance</h4>
                <p><strong>Priority:</strong> <span class="threat-level-${site.lawEnforcementRelevance.priority.toLowerCase()}">${site.lawEnforcementRelevance.priority}</span></p>
                <p><strong>Reasons:</strong></p>
                <ul>
                    ${site.lawEnforcementRelevance.reasons.map(reason => `<li>${reason}</li>`).join('')}
                </ul>
                <p><strong>Evidence Types:</strong> ${site.lawEnforcementRelevance.evidenceTypes.join(', ')}</p>
                ${site.lawEnforcementRelevance.jurisdiction ? `<p><strong>Jurisdiction:</strong> ${site.lawEnforcementRelevance.jurisdiction.join(', ')}</p>` : ''}
            </div>
            ` : ''}
            
            <div>
                <h4 class="subsection-title">Recommended Actions</h4>
                <ul>
                    ${(site.recommendedActions || [
                        'Monitor for activity and new listings',
                        'Trace cryptocurrency wallets if present',
                        'Consider infiltration of communication channels',
                        'Preserve evidence with chain of custody'
                    ]).map(action => `<li>${action}</li>`).join('')}
                </ul>
            </div>
        </div>
        `).join('')}
    </div>

    <div id="threat-actors" class="section">
        <h2 class="section-title">6. Threat Actor Profiles</h2>
        ${(report.threatActors || []).map(actor => `
        <div style="margin-bottom: 20px; padding: 15px; border: 1px solid #d1d5db; border-radius: 8px;">
            <h3 class="subsection-title">${actor.alias}</h3>
            <p><strong>Reputation Score:</strong> ${actor.reputationScore}/100</p>
            <p><strong>Active Since:</strong> ${actor.activeSince}</p>
            <p><strong>Listings:</strong> ${actor.numberOfListings}</p>
            <p><strong>Specialties:</strong> ${actor.specialties.join(', ')}</p>
            <p><strong>Description:</strong> ${actor.description}</p>
        </div>
        `).join('')}
    </div>

    <div id="financial" class="section">
        <h2 class="section-title">7. Financial Intelligence</h2>
        <p><strong>Cryptocurrencies:</strong> ${report.financialIntelligence.cryptocurrencies.join(', ')}</p>
        <p><strong>Mixing Services:</strong> ${report.financialIntelligence.mixingServices.join(', ')}</p>
        <p><strong>Notes:</strong> ${report.financialIntelligence.notes}</p>
    </div>

    <div id="risk-assessment" class="section">
        <h2 class="section-title">8. Risk & Impact Assessment</h2>
        <p><strong>National Security Impact:</strong> ${report.riskAssessment.nationalSecurityImpact}</p>
        <p><strong>Organized Crime Involvement:</strong> ${report.riskAssessment.organizedCrimeInvolvement}</p>
        <h3 class="subsection-title">Cybercrime Indicators</h3>
        <ul>
            ${(report.riskAssessment?.cybercrimeIndicators || []).map(indicator => `<li>${indicator}</li>`).join('')}
        </ul>
    </div>

    <div id="recommendations" class="section">
        <h2 class="section-title">9. Recommendations for Law Enforcement</h2>
        <h3 class="subsection-title">Monitoring Strategies</h3>
        <ul>
            ${(report.recommendations?.monitoringStrategies || []).map(strategy => `<li>${strategy}</li>`).join('')}
        </ul>
        <h3 class="subsection-title">Takedown Suggestions</h3>
        <ul>
            ${(report.recommendations?.takedownSuggestions || []).map(suggestion => `<li>${suggestion}</li>`).join('')}
        </ul>
        <h3 class="subsection-title">Infiltration Approaches</h3>
        <ul>
            ${(report.recommendations?.infiltrationApproaches || []).map(approach => `<li>${approach}</li>`).join('')}
        </ul>
        <h3 class="subsection-title">Evidence Preservation</h3>
        <ul>
            ${(report.recommendations?.evidencePreservation || []).map(preservation => `<li>${preservation}</li>`).join('')}
        </ul>
    </div>`
  }

  private renderMethodology(text: string): string {
    const lines = (text || '').split('\n').map(l => l.trim()).filter(Boolean)
    const intro: string[] = []
    const bullets: string[] = []
    let seenBullet = false
    for (const line of lines) {
      if (line.startsWith('•')) {
        bullets.push(line.replace(/^•\s*/, ''))
        seenBullet = true
      } else if (!seenBullet) {
        intro.push(line)
      } else {
        // If non-bullet appears after bullets, treat as paragraph continuation
        intro.push(line)
      }
    }
    const introHtml = intro.length ? intro.map(p => `<p>${p}</p>`).join('') : ''
    const listHtml = bullets.length ? `<ul class="methodology-list">${bullets.map(b => `<li>${b}</li>`).join('')}</ul>` : ''
    return `${introHtml}${listHtml}`
  }

  private generateAppendicesSection(report: DarkWebReport): string {
    return `
    <div id="appendices" class="section page-break">
        <h2 class="section-title">10. Appendices</h2>
        <h3 class="subsection-title">Glossary</h3>
        <table class="website-table">
            <thead>
                <tr>
                    <th>Term</th>
                    <th>Definition</th>
                </tr>
            </thead>
            <tbody>
                ${Object.entries(this.getAppendicesData().glossary).map(([term, definition]) => `
                <tr>
                    <td><strong>${term}</strong></td>
                    <td>${definition}</td>
                </tr>
                `).join('')}
            </tbody>
        </table>
        <h3 class="subsection-title">References</h3>
        <ul>
            ${this.getAppendicesData().references.map(ref => `<li>${ref}</li>`).join('')}
        </ul>
    </div>
    <div class="confidential-footer">
        CONFIDENTIAL - FOR LAW ENFORCEMENT USE ONLY
    </div>`
  }
}
