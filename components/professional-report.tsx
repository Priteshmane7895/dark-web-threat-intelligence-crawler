'use client'

import React, { useState } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Badge } from './ui/badge'
import { Download, FileText, Shield, AlertTriangle, Users, DollarSign } from 'lucide-react'
import { Alert, AlertDescription } from './ui/alert'

interface ProfessionalReportProps {
  searchResults: any[]
  onGenerateReport: (reportData: any) => void
}

export function ProfessionalReport({ searchResults, onGenerateReport }: ProfessionalReportProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [reportData, setReportData] = useState<any>(null)
  const [customTitle, setCustomTitle] = useState('')
  const [organization, setOrganization] = useState('GH Raisoni College of Engineering and Management, Pune')
  const [analyst, setAnalyst] = useState('Senior Analyst')
  const [showPreview, setShowPreview] = useState(false)

  const generateReport = async () => {
    if (searchResults.length === 0) {
      alert('No search results available to generate report')
      return
    }

    setIsGenerating(true)
    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          websites: searchResults,
          customTitle: customTitle || undefined,
          organization,
          analyst
        })
      })

      if (!response.ok) {
        throw new Error('Failed to generate report')
      }

      const data = await response.json()
      setReportData(data)
      onGenerateReport(data)
    } catch (error) {
      console.error('Report generation error:', error)
      alert('Failed to generate report. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const downloadHTML = () => {
    if (!reportData?.htmlReport) return
    const blob = new Blob([reportData.htmlReport], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `threat-intelligence-report-${Date.now()}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const downloadViaApi = async (format: 'pdf' | 'docx') => {
    try {
      const isSingle = searchResults.length === 1
      const payload: any = isSingle
        ? {
            websites: [searchResults[0]],
            customTitle: customTitle || undefined,
            organization,
            analyst,
            format,
            mode: 'single'
          }
        : {
            websites: searchResults,
            customTitle: customTitle || undefined,
            organization,
            analyst,
            format,
            mode: 'aggregate'
          }

      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!response.ok) {
        let message = 'Failed to generate report'
        try {
          const err = await response.json()
          if (err?.details) message += `: ${err.details}`
          else if (err?.error) message += `: ${err.error}`
        } catch {}
        throw new Error(message)
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `threat-intelligence-report-${Date.now()}.${format}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (e: any) {
      console.error(e)
      alert(e?.message || 'Failed to download report')
    }
  }

  const getThreatLevelColor = (level: string) => {
    switch (level) {
      case 'Critical': return 'bg-red-100 text-red-800 border-red-200'
      case 'High': return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'Medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'Low': return 'bg-green-100 text-green-800 border-green-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getThreatLevelIcon = (level: string) => {
    switch (level) {
      case 'Critical': return <AlertTriangle className="w-4 h-4" />
      case 'High': return <AlertTriangle className="w-4 h-4" />
      case 'Medium': return <Shield className="w-4 h-4" />
      case 'Low': return <Shield className="w-4 h-4" />
      default: return <Shield className="w-4 h-4" />
    }
  }

  const criticalSites = searchResults.filter(r => r.threatLevel === 'Critical').length
  const highRiskSites = searchResults.filter(r => r.threatLevel === 'High').length
  const mediumRiskSites = searchResults.filter(r => r.threatLevel === 'Medium').length
  const lowRiskSites = searchResults.filter(r => r.threatLevel === 'Low').length
  const leRelevantSites = searchResults.filter(r => 
    r.threatLevel === 'Critical' || r.threatLevel === 'High' || 
    r.category === 'Marketplace' || r.category === 'Fraud/Scam'
  ).length

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Professional Threat Intelligence Report
          </CardTitle>
          <CardDescription>
            Generate comprehensive law enforcement reports with professional formatting and analysis
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="organization">Organization</Label>
              <Input
                id="organization"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="GH Raisoni College of Engineering and Management, Pune"
              />
            </div>
            <div>
              <Label htmlFor="analyst">Analyst</Label>
              <Input
                id="analyst"
                value={analyst}
                onChange={(e) => setAnalyst(e.target.value)}
                placeholder="Senior Analyst"
              />
            </div>
          </div>
          
          <div>
            <Label htmlFor="customTitle">Custom Report Title (Optional)</Label>
            <Input
              id="customTitle"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g., Analysis of Darknet Marketplaces and Forums"
            />
          </div>

          <Button 
            onClick={generateReport} 
            disabled={isGenerating || searchResults.length === 0}
            className="w-full"
          >
            {isGenerating ? 'Generating Report...' : 'Generate Professional Report'}
          </Button>
        </CardContent>
      </Card>

      {searchResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Report Summary</CardTitle>
            <CardDescription>Overview of data to be included in the report</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{criticalSites}</div>
                <div className="text-sm text-gray-600">Critical</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{highRiskSites}</div>
                <div className="text-sm text-gray-600">High Risk</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{mediumRiskSites}</div>
                <div className="text-sm text-gray-600">Medium</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{lowRiskSites}</div>
                <div className="text-sm text-gray-600">Low Risk</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{leRelevantSites}</div>
                <div className="text-sm text-gray-600">LE Relevant</div>
              </div>
            </div>
            
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                This report will include {searchResults.length} identified sites with comprehensive 
                threat analysis, law enforcement recommendations, and professional formatting.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}

      {reportData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Generated Report
            </CardTitle>
            <CardDescription>
              Report ID: {reportData.report?.reportId} | Generated: {reportData.report?.generatedDate}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold mb-2">Report Details</h4>
                <p><strong>Title:</strong> {reportData.report?.title}</p>
                <p><strong>Organization:</strong> {reportData.report?.organization}</p>
                <p><strong>Analyst:</strong> {reportData.report?.analyst}</p>
                <p><strong>Classification:</strong> {reportData.report?.classification}</p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Key Findings</h4>
                <ul className="text-sm space-y-1">
                  {reportData.report?.keyFindings?.slice(0, 3).map((finding: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-blue-600">•</span>
                      <span>{finding}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={downloadHTML} className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                Download HTML Report
              </Button>
              <Button onClick={() => downloadViaApi('pdf')} variant="outline" className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                Download PDF
              </Button>
              <Button onClick={() => downloadViaApi('docx')} variant="outline" className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                Download DOCX
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowPreview(!showPreview)}
              >
                {showPreview ? 'Hide Preview' : 'Show Preview'}
              </Button>
            </div>

            {showPreview && (
              <div className="mt-4 border rounded-lg p-4 bg-gray-50 max-h-96 overflow-y-auto">
                <div dangerouslySetInnerHTML={{ __html: reportData.htmlReport }} />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
