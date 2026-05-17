import { NextRequest, NextResponse } from 'next/server'
import { ProfessionalReportGenerator } from '../../../../../lib/report-generator'

// In-memory storage for reports (in production, use a database)
const reportStorage = new Map<string, any>()

export async function GET(
  request: NextRequest,
  { params }: { params: { reportId: string } }
) {
  try {
    const { reportId } = params
    
    // Get report from storage (in production, fetch from database)
    const report = reportStorage.get(reportId)
    
    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 })
    }

    // Generate HTML report
    const generator = new ProfessionalReportGenerator()
    const htmlReport = generator.generateHTMLReport(report)

    // Return as downloadable HTML file
    return new NextResponse(htmlReport, {
      headers: {
        'Content-Type': 'text/html',
        'Content-Disposition': `attachment; filename="threat-intelligence-report-${reportId}.html"`,
        'Cache-Control': 'no-cache'
      }
    })

  } catch (error) {
    console.error('Report download error:', error)
    return NextResponse.json(
      { error: 'Failed to download report' },
      { status: 500 }
    )
  }
}

// Store report data (called from the main report generation endpoint)
export function storeReport(reportId: string, report: any) {
  reportStorage.set(reportId, report)
}






