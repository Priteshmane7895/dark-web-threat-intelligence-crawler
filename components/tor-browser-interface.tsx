"use client"

import { useState, useMemo, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProfessionalReport } from "./professional-report"
import {
  Shield,
  Globe,
  Search,
  Filter,
  Eye,
  FileText,
  ExternalLink,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Settings,
  X,
  Lock,
  RefreshCw,
  Server,
  Network,
  Minimize2,
  Maximize2,
  Flag,
  Tag,
  AlertCircle,
  Info,
  ShieldCheck,
  Download,
  Printer,
  Share2,
} from "lucide-react"
import { FixedSizeList as List } from "react-window"
import AutoSizer from "react-virtualized-auto-sizer"

// Seeded random number generator for consistent SSR/client values
const seededRandom = (seed: number) => {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

const AnimatedOnionBackground = () => {
  const onions = useMemo(() => {
    return Array.from({ length: 20 }, (_, i) => {
      const angle = i * 137.5 // Golden angle for natural distribution
      const radius = Math.sqrt(i) * 15 // Spiral outward
      const centerX = 50
      const centerY = 50

      // Use seeded random for consistent values
      const random1 = seededRandom(i * 0.1)
      const random2 = seededRandom(i * 0.1 + 1)
      const random3 = seededRandom(i * 0.1 + 2)
      const random4 = seededRandom(i * 0.1 + 3)

      const x = centerX + radius * Math.cos((angle * Math.PI) / 180) + (random1 - 0.5) * 20
      const y = centerY + radius * Math.sin((angle * Math.PI) / 180) + (random2 - 0.5) * 20

      const clampedX = Math.max(5, Math.min(95, x))
      const clampedY = Math.max(5, Math.min(95, y))

      const distanceFromCenter = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2))
      const sizeMultiplier = Math.max(0.4, 1 - distanceFromCenter / 100)
      const baseSize = 50 + random3 * 40

      return {
        id: i,
        size: baseSize * sizeMultiplier,
        x: clampedX,
        y: clampedY,
        duration: 15 + random4 * 10,
        delay: i * 0.5,
        opacity: 0.3 + random1 * 0.4,
      }
    })
  }, [])

  const leftCornerOnions = useMemo(() => {
    const seed = 100 // Different seed for left corner onions
    const random1 = seededRandom(seed * 0.1)
    const random2 = seededRandom(seed * 0.1 + 1)
    const random3 = seededRandom(seed * 0.1 + 2)
    const random4 = seededRandom(seed * 0.1 + 3)
    const random5 = seededRandom(seed * 0.1 + 4)

    return [
      {
        id: "left-1",
        size: 55 + random1 * 25,
        x: 8 + random2 * 12, // Left side (8-20%)
        y: 10 + random3 * 15, // Top area (10-25%)
        duration: 18 + random4 * 8,
        delay: random5 * 3,
        opacity: 0.35 + random1 * 0.3,
      },
    ]
  }, [])

  const allOnions = [...onions, ...leftCornerOnions]

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      {allOnions.map((onion) => (
        <div
          key={onion.id}
          className="absolute animate-float"
          style={{
            left: `${onion.x}%`,
            top: `${onion.y}%`,
            animationDuration: `${onion.duration}s`,
            animationDelay: `${onion.delay}s`,
            opacity: onion.opacity,
          }}
        >
          <img
            src="/tor-onion-background.png"
            alt="Tor Onion"
            width={onion.size}
            height={onion.size}
            className="drop-shadow-lg"
            style={{
              filter: "brightness(1.1) contrast(1.2) saturate(1.1) blur(1px)",
            }}
          />
        </div>
      ))}
    </div>
  )
}

function TorBrowserInterface() {
  const [isConnected, setIsConnected] = useState(false)
  const [connectionProgress, setConnectionProgress] = useState(0)
  const [selectedConnection, setSelectedConnection] = useState("")
  const [connectionType, setConnectionType] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [hasSearched, setHasSearched] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedThreatLevel, setSelectedThreatLevel] = useState("all")
  const [activeTab, setActiveTab] = useState("results")
  const [selectedResult, setSelectedResult] = useState<any>(null)
  const [showReportModal, setShowReportModal] = useState(false)
  const [showProfessionalReport, setShowProfessionalReport] = useState(false)
  const [reportData, setReportData] = useState<any>(null)
  const [isGeneratingReport, setIsGeneratingReport] = useState(false)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [reportProgress, setReportProgress] = useState(0)
  const [startTime] = useState(Date.now())
  const [runtime, setRuntime] = useState("00:00:00")
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searchHistory, setSearchHistory] = useState<any[]>([])
  const [showConnectionOptions, setShowConnectionOptions] = useState(false)
  const [ipInfo, setIpInfo] = useState<any | null>(null)
  const [connectError, setConnectError] = useState<string | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [searchProgress, setSearchProgress] = useState(0)
  const ongoingAbortControllerRef = useRef<AbortController | null>(null)
  const currentSearchTokenRef = useRef<number>(0)

  // Optimized runtime update to prevent lag
  const updateRuntime = useCallback(() => {
    const now = Date.now()
    const diff = Math.floor((now - startTime) / 1000)
    const hours = Math.floor(diff / 3600)
    const minutes = Math.floor((diff % 3600) / 60)
    const seconds = diff % 60
    const formattedTime = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
    setRuntime(formattedTime)
  }, [startTime])

  // Update runtime every second only when connected
  useEffect(() => {
    if (!isConnected) return

    const interval = setInterval(updateRuntime, 1000)
    return () => clearInterval(interval)
  }, [isConnected, updateRuntime])

  const inferCategory = (title: string, url: string) => {
    const text = `${title} ${url}`.toLowerCase()
    if (text.includes("market") || text.includes("shop")) return "Marketplace"
    if (text.includes("news") || text.includes("blog")) return "News"
    if (text.includes("social") || text.includes("forum")) return "Social Media"
    if (text.includes("fraud") || text.includes("card") || text.includes("phish")) return "Fraud"
    if (text.includes("hack") || text.includes("exploit") || text.includes("tool")) return "Hacking"
    if (text.includes("duckduckgo") || text.includes("search")) return "Safe"
    return "Safe"
  }

  const inferThreat = (category: string, title: string, url: string) => {
    const text = `${category} ${title} ${url}`.toLowerCase()
    const critical = [
      "ransomware",
      "zero day",
      "0day",
      "exploit pack",
      "botnet",
      "ddos for hire",
      "hitman",
      "weapons for sale",
    ]
    const high = [
      "market",
      "shop",
      "counterfeit",
      "carding",
      "skimmer",
      "exploit",
      "malware",
      "stealer",
      "phish",
      "drugs",
      "fraud",
      "hack",
    ]
    const medium = [
      "forum",
      "leak",
      "paste",
      "crypto mixer",
      "tumblr clone",
      "social",
    ]

    if (critical.some(k => text.includes(k))) return "Critical"
    if (high.some(k => text.includes(k))) return "High"
    if (medium.some(k => text.includes(k))) return "Medium"

    // Category-based fallback
    switch (category.toLowerCase()) {
      case "hacking":
      case "marketplace":
      case "fraud":
        return "High"
      case "news":
      case "social media":
        return "Low"
      default:
        return "Low"
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) return

    const searchEntry = {
      id: Date.now(),
      query: searchQuery,
      timestamp: new Date().toLocaleString(),
      resultsCount: 0,
    }
    setSearchHistory((prev) => [searchEntry, ...prev.slice(0, 9)])

    try {
      // cancel previous search if any
      if (ongoingAbortControllerRef.current) {
        ongoingAbortControllerRef.current.abort()
      }
      // clear old results and switch to results tab immediately
      setHasSearched(true)
      setActiveTab("results")
      setSearchResults([])

      const abortController = new AbortController()
      ongoingAbortControllerRef.current = abortController
      const searchToken = Date.now()
      currentSearchTokenRef.current = searchToken

      setIsSearching(true)
      setSearchProgress(0)
      let finished = false
      const interval = setInterval(() => {
        setSearchProgress((prev) => {
          if (finished) return prev
          const next = prev + 3
          return next >= 90 ? 90 : next
        })
      }, 100)
      const mode = connectionType === "proxy" ? "proxy" : "direct"
      const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}&mode=${mode}`, {
        signal: abortController.signal,
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || "Search failed")
      const rawResults: Array<{ id?: string; onionLink: string; title?: string; description?: string }> =
        data.results || []

      const batchSize = 50
      for (let i = 0; i < rawResults.length; i += batchSize) {
        // stop updating if a newer search has started
        if (currentSearchTokenRef.current !== searchToken) break
        const batch = rawResults.slice(i, i + batchSize).map((r, idx) => {
          const cat = inferCategory(r.title || "", r.onionLink || "")
          const threat = inferThreat(cat, r.title || "", r.onionLink || "")
          return {
            id: r.id || i + idx,
            onionLink: r.onionLink,
            category: cat,
            // Single source of truth: show only threatLevel
            threatLevel: threat,
            title: r.title || r.onionLink,
            description: r.description || "",
            lastSeen: new Date().toISOString().split("T")[0],
            hostingCountry: "Unknown",
            sslCert: "Unknown",
            threatTags: [],
            extractedText: "Preview not available.",
            domainAge: "Unknown",
            trafficRank: "Unknown",
          }
        })
        setSearchResults((prev) => [...prev, ...batch])
        // allow the browser to paint between batches
        await new Promise((resolve) => setTimeout(resolve, 0))
        setSearchProgress((prev) => (prev < 95 ? Math.min(95, prev + 2) : prev))
      }
      if (currentSearchTokenRef.current === searchToken) {
        setSearchHistory((prev) => [{ ...prev[0], resultsCount: rawResults.length }, ...prev.slice(1)])
      }
      finished = true
      clearInterval(interval)
      setSearchProgress(100)
      setTimeout(() => {
        setIsSearching(false)
        setSearchProgress(0)
      }, 400)
    } catch (e) {
      setHasSearched(true)
      setSearchResults([])
      setSearchProgress(0)
      setIsSearching(false)
    }
  }

  const filteredResults = useMemo(() => {
    return searchResults.filter((result) => {
      const categoryMatch = selectedCategory === "all" || result.category.toLowerCase() === selectedCategory.toLowerCase()
      const threatMatch =
        selectedThreatLevel === "all" || result.threatLevel.toLowerCase() === selectedThreatLevel.toLowerCase()
      return categoryMatch && threatMatch
    })
  }, [searchResults, selectedCategory, selectedThreatLevel])

  const generateProfessionalReport = async (result: any) => {
    setSelectedResult(result)
    setIsGeneratingReport(true)
    setReportProgress(0)
    setShowReportModal(true)

    try {
      // Update progress
      setReportProgress(20)
      
      // Prepare the website data for the comprehensive report
      const websiteData = {
        title: result.title || 'Unknown Site',
        url: result.onionLink || '',
        category: result.category || 'Unknown',
        threatLevel: result.threatLevel || 'Low',
        description: result.description || 'No description available',
        lastSeen: result.lastSeen || new Date().toISOString().split('T')[0],
        hostingCountry: result.hostingCountry || 'Unknown'
      }

      setReportProgress(40)

      // Call the comprehensive report generation API
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          websites: [websiteData],
          organization: 'Cyber Threat Intelligence Unit',
          analyst: 'Senior Analyst',
          customTitle: `Single-Site Threat Analysis: ${result.title}`
        })
      })

      setReportProgress(80)

      if (!response.ok) {
        throw new Error('Failed to generate comprehensive report')
      }

      const data = await response.json()
      
      setReportProgress(100)
      
      // Set the comprehensive report data
      setReportData({
        ...data,
        singleSite: true,
        targetSite: result
      })
      
    } catch (error) {
      console.error('Report generation error:', error)
      // Fallback to simple report if API fails
      const simpleReport = {
        id: `THREAT-${Date.now()}`,
        generatedAt: new Date().toISOString(),
        target: {
          onionLink: result.onionLink,
          title: result.title,
          description: result.description,
          category: result.category,
          threatLevel: result.threatLevel,
          lastSeen: result.lastSeen,
          hostingCountry: result.hostingCountry || "Unknown"
        },
        analysis: {
          riskScore: result.threatLevel === "Critical" ? 95 : result.threatLevel === "High" ? 80 : result.threatLevel === "Medium" ? 60 : 30,
          threatVector: result.category,
          confidenceLevel: "High",
          lastUpdated: new Date().toISOString(),
          indicators: [
            "Onion service detected",
            "Dark web presence confirmed",
            result.threatLevel !== "Low" ? "High-risk content identified" : "Standard content",
            "Anonymous hosting environment"
          ]
        },
        recommendations: [
          "Monitor this service for changes in threat level",
          "Add to threat intelligence database",
          "Consider blocking access from corporate networks",
          "Report to relevant authorities if illegal content detected"
        ],
        metadata: {
          reportVersion: "1.0",
          generatedBy: "Dark Web Threat Intelligence Crawler",
          scanDuration: "2.3 seconds",
          dataSource: "Tor Network Analysis"
        },
        error: 'Comprehensive report generation failed, showing basic report'
      }
      setReportData(simpleReport)
    } finally {
      setIsGeneratingReport(false)
    }
  }

  const exportReportToPDF = async () => {
    if (!reportData) return
    
    setIsGeneratingPDF(true)
    try {
      // Prepare the report data for the API
      const reportPayload = {
        websites: [{
          title: reportData.target?.title || 'Unknown Site',
          url: reportData.target?.onionLink || reportData.target?.url || 'N/A',
          category: reportData.target?.category || 'Unknown',
          threatLevel: reportData.target?.threatLevel || 'Unknown',
          description: reportData.target?.description || 'No description available',
          lastSeen: reportData.target?.lastSeen || 'Unknown',
          hostingCountry: reportData.target?.hostingCountry || 'Unknown',
          firstSeen: reportData.target?.firstSeen || 'Unknown',
          status: reportData.target?.status || 'Unknown',
          technology: reportData.target?.technology || 'Unknown',
          lawEnforcementRelevant: reportData.target?.lawEnforcementRelevant || false
        }],
        organization: reportData.metadata?.generatedBy || 'Dark Web Intelligence Unit',
        analyst: 'Automated Analysis System',
        format: 'pdf',
        mode: 'single'
      }

      // Call the API to generate PDF
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reportPayload)
      })

      if (!response.ok) {
        throw new Error('Failed to generate PDF report')
      }

      // Get the PDF blob
      const pdfBlob = await response.blob()
      
      // Create download link
      const url = URL.createObjectURL(pdfBlob)
      const a = document.createElement('a')
      a.href = url
      a.download = `threat-intelligence-report-${Date.now()}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert('Failed to generate PDF report. Please try again.')
    } finally {
      setIsGeneratingPDF(false)
    }
  }

  const exportReportToJSON = () => {
    if (!reportData) return
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `threat-report-${reportData.id}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const printReport = () => {
    if (!reportData) return
    
    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Threat Intelligence Report - ${reportData.id}</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              .header { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
              .section { margin-bottom: 20px; }
              .section h3 { color: #333; border-bottom: 1px solid #ccc; padding-bottom: 5px; }
              .indicator { margin: 5px 0; }
              .recommendation { margin: 5px 0; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>THREAT INTELLIGENCE REPORT</h1>
              <p><strong>Report ID:</strong> ${reportData.id}</p>
              <p><strong>Generated:</strong> ${new Date(reportData.generatedAt).toLocaleString()}</p>
            </div>
            
            <div class="section">
              <h3>TARGET INFORMATION</h3>
              <p><strong>Onion Link:</strong> ${reportData.target.onionLink}</p>
              <p><strong>Title:</strong> ${reportData.target.title}</p>
              <p><strong>Category:</strong> ${reportData.target.category}</p>
              <p><strong>Threat Level:</strong> ${reportData.target.threatLevel}</p>
              <p><strong>Last Seen:</strong> ${reportData.target.lastSeen}</p>
            </div>
            
            <div class="section">
              <h3>SECURITY ANALYSIS</h3>
              <p><strong>Risk Score:</strong> ${reportData.analysis?.riskScore || 'N/A'}/100</p>
              <p><strong>Threat Vector:</strong> ${reportData.analysis?.threatVector || 'Unknown'}</p>
              <p><strong>Confidence Level:</strong> ${reportData.analysis?.confidenceLevel || 'Low'}</p>
              <h4>Threat Indicators:</h4>
              ${(reportData.analysis?.indicators || []).map((indicator: string) => `<div class="indicator">• ${indicator}</div>`).join('')}
            </div>
            
            <div class="section">
              <h3>RECOMMENDATIONS</h3>
              ${reportData.recommendations.map((rec: string) => `<div class="recommendation">• ${rec}</div>`).join('')}
            </div>
          </body>
        </html>
      `)
      printWindow.document.close()
      printWindow.print()
    }
  }

  const getThreatLevelColor = (level?: string) => {
    const key = (level || '').toLowerCase()
    switch (key) {
      case "low":
        return "bg-green-100 text-green-800 border-green-200"
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "high":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "critical":
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-900 border-gray-200"
    }
  }

  const getCategoryColor = (category?: string) => {
    const key = (category || '').toLowerCase()
    switch (key) {
      case "safe":
        return "bg-green-100 text-green-800 border-green-200"
      case "news":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "social media":
        return "bg-purple-100 text-purple-800 border-purple-200"
      case "marketplace":
        return "bg-red-100 text-red-800 border-red-200"
      case "fraud":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "hacking":
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-900 border-gray-200"
    }
  }

  const getThreatLevelIcon = (level: string) => {
    switch (level.toLowerCase()) {
      case "low":
        return <CheckCircle className="w-4 h-4 text-green-600" />
      case "medium":
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />
      case "high":
        return <AlertCircle className="w-4 h-4 text-orange-600" />
      case "critical":
        return <XCircle className="w-4 h-4 text-red-600" />
      default:
        return <Shield className="w-4 h-4 text-gray-600" />
    }
  }

  const handleConnect = (type: "direct" | "proxy") => {
    setSelectedConnection(type)
    setConnectionType(type)
    setConnectError(null)
    setIsConnected(false)
    setIpInfo(null)
    setConnectionProgress(0)

    let finished = false
    const interval = setInterval(() => {
      setConnectionProgress((prev) => {
        if (finished) return prev
        const next = prev + 10
        // Cap progress at 90% while waiting for backend verification
        return next >= 90 ? 90 : next
      })
    }, 200)

    const mode = type === "proxy" ? "proxy" : "direct"
    fetch(`/api/tor?mode=${mode}`)
      .then((r) => r.json())
      .then((data) => {
        finished = true
        clearInterval(interval)
        if (data?.ok && data?.isTor) {
          setIpInfo(data.ipInfo || { ip: data.ip })
          setConnectionProgress(100)
          setIsConnected(true)
        } else {
          setConnectionProgress(0)
          setIsConnected(false)
          setConnectError(
            data?.error || "Tor connection failed, please start Tor service.",
          )
        }
      })
      .catch((err) => {
        finished = true
        clearInterval(interval)
        setConnectionProgress(0)
        setIsConnected(false)
        setConnectError(
          err?.message || "Tor connection failed, please start Tor service.",
        )
      })
  }

  return (
    <div
      className={`min-h-screen text-white relative ${hasSearched ? "bg-gray-50" : "bg-gradient-to-br from-purple-950 via-black to-purple-950"}`}
    >
      {isSearching && (
        <div className="fixed top-0 left-0 right-0 z-40">
          <div className="h-1 bg-purple-900/20">
            <div
              className="h-1 bg-gradient-to-r from-purple-600 to-purple-400 transition-[width] duration-100 ease-linear"
              style={{ width: `${searchProgress}%` }}
            />
          </div>
        </div>
      )}
      <AnimatedOnionBackground />

      {/* Software Window Header */}
      <div
        className={`border-b border-purple-900/50 backdrop-blur-sm relative z-10 ${
          isConnected && searchQuery ? "bg-purple-950/90" : "bg-purple-950/60"
        }`}
      >
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-700 to-purple-800 rounded-lg flex items-center justify-center shadow-lg shadow-purple-600/40">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">Threat Intelligence Crawler</h1>
              <p className="text-xs text-purple-400">Anonymous Browsing Software</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="hover:bg-purple-900/50 text-purple-300">
              <Settings className="w-4 h-4" />
            </Button>
            <div className="flex items-center gap-1 ml-2">
              <Button variant="ghost" size="sm" className="hover:bg-purple-900/50 text-purple-300 w-8 h-8 p-0">
                <Minimize2 className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="hover:bg-purple-900/50 text-purple-300 w-8 h-8 p-0">
                <Maximize2 className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="hover:bg-red-600/30 text-red-300 w-8 h-8 p-0">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Connection Status Bar */}
      <div className="bg-gradient-to-r from-purple-950/80 to-black/80 border-b border-purple-800/40 p-3 backdrop-blur-sm relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {isConnected ? (
                <div className="w-4 h-4 bg-green-500 rounded-full shadow-lg shadow-green-500/50 animate-pulse" />
              ) : (
                <div className="w-4 h-4 bg-red-500 rounded-full shadow-lg shadow-red-500/50 animate-pulse" />
              )}
              <span className="text-sm font-medium text-white">
                {isConnected ? "Connected to Tor Network" : "Disconnected"}
              </span>
            </div>

            {isConnected && (
              <Badge className="bg-gradient-to-r from-purple-800 to-purple-700 text-white shadow-lg shadow-purple-600/30">
                <Lock className="w-3 h-3 mr-1" />
                Secure
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-3">
            {isConnected && (
              <Badge variant="outline" className="border-purple-600/60 text-purple-400 bg-purple-950/50">
                IP: {ipInfo?.ip || "Unknown"} | Location: {ipInfo?.city ? `${ipInfo.city}, ${ipInfo.country}` : ipInfo?.country || "Unknown"}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 relative z-10 pb-20">
        {!isConnected ? (
          <div className="max-w-2xl mx-auto">
            <Card className="bg-gradient-to-br from-purple-950/60 to-black/50 border-purple-800/60 backdrop-blur-sm shadow-2xl shadow-purple-950/40">
              <CardHeader className="text-center">
                <div className="mx-auto w-20 h-20 bg-gradient-to-br from-purple-700 to-purple-800 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-purple-600/40 animate-pulse">
                  <Globe className="w-10 h-10 text-white" />
                </div>
                <CardTitle className="text-3xl text-white mb-2">Connect to Tor Network</CardTitle>
                <p className="text-purple-300">Choose your connection method to start anonymous browsing</p>
                {connectError && (
                  <p className="mt-3 text-red-300">{connectError}</p>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                {connectionProgress > 0 && connectionProgress < 100 && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-purple-300">
                        Connecting via {connectionType === "direct" ? "Direct Tor" : "Tor with Proxy"}
                        ...
                      </span>
                      <span className="text-purple-300">{connectionProgress}%</span>
                    </div>
                    <Progress value={connectionProgress} className="h-3 bg-purple-950/70">
                      <div
                        className="h-full bg-gradient-to-r from-purple-700 to-purple-600 rounded-full shadow-lg shadow-purple-600/60"
                        style={{ width: `${connectionProgress}%` }}
                      />
                    </Progress>
                  </div>
                )}

                {!showConnectionOptions && connectionProgress === 0 && (
                  <div className="grid grid-cols-1 gap-4">
                    <Button
                      onClick={() => handleConnect("direct")}
                      className={`w-full h-16 shadow-lg transition-all duration-300 hover:scale-[1.02] ${
                        selectedConnection === "direct"
                          ? "bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 shadow-green-500/25 hover:shadow-green-500/40"
                          : "bg-gradient-to-r from-purple-800 to-purple-700 hover:from-purple-700 hover:to-purple-600 shadow-purple-600/30 hover:shadow-purple-600/50"
                      } text-white`}
                      disabled={connectionProgress > 0 && connectionProgress < 100}
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src="/connect-tor-icon.png"
                          alt="Tor Onion"
                          className="w-6 h-6 drop-shadow-lg"
                          style={{ filter: "brightness(1.3) contrast(1.3) saturate(1.2)" }}
                        />
                        <div className="text-left">
                          <div className="font-medium">Connect with Tor</div>
                          <div className="text-sm opacity-90">Direct connection to Tor network</div>
                        </div>
                      </div>
                    </Button>

                    <Button
                      onClick={() => handleConnect("proxy")}
                      className={`w-full h-16 shadow-lg transition-all duration-300 hover:scale-[1.02] ${
                        selectedConnection === "proxy"
                          ? "bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 shadow-green-500/25 hover:shadow-green-500/40"
                          : "bg-gradient-to-r from-purple-800 to-purple-700 hover:from-purple-700 hover:to-purple-600 shadow-purple-600/30 hover:shadow-purple-600/50"
                      } text-white`}
                      disabled={connectionProgress > 0 && connectionProgress < 100}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Server className="w-6 h-6" />
                          <Network className="w-3 h-3 absolute -top-1 -right-1 text-purple-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium">Connect Tor with Proxy</div>
                          <div className="text-sm opacity-90">Route through proxy server first</div>
                        </div>
                      </div>
                    </Button>
                  </div>
                )}

                {connectionProgress > 0 && connectionProgress < 100 && (
                  <div className="text-center">
                    <RefreshCw className="w-8 h-8 mx-auto mb-2 animate-spin text-purple-500 drop-shadow-lg" />
                    <p className="text-sm text-purple-300">
                      Establishing {connectionType === "direct" ? "direct" : "proxy-routed"} connection...
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-4 pt-4">
                  <div className="text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-800/40 to-purple-900/30 rounded-lg flex items-center justify-center mx-auto mb-2 shadow-lg shadow-purple-700/20">
                      <Shield className="w-6 h-6 text-purple-500" />
                    </div>
                    <h3 className="font-medium text-white">Anonymous</h3>
                    <p className="text-sm text-purple-400">Hide your identity</p>
                  </div>
                  <div className="text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-800/40 to-purple-900/30 rounded-lg flex items-center justify-center mx-auto mb-2 shadow-lg shadow-purple-700/20">
                      <Lock className="w-6 h-6 text-purple-500" />
                    </div>
                    <h3 className="font-medium text-white">Encrypted</h3>
                    <p className="text-sm text-purple-400">Secure connection</p>
                  </div>
                  <div className="text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-800/40 to-purple-900/30 rounded-lg flex items-center justify-center mx-auto mb-2 shadow-lg shadow-purple-700/20">
                      <Search className="w-6 h-6 text-purple-500" />
                    </div>
                    <h3 className="font-medium text-white">Intelligence</h3>
                    <p className="text-sm text-purple-400">Scan Dark Web Threats</p>
                  </div>
                </div>

                <div className="text-center pt-6 border-t border-purple-800/40">
                  <p className="text-lg font-medium text-purple-300">
                    Welcome to 'Dark Web Threat Intelligence Crawler'
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className={hasSearched ? "w-full" : "max-w-4xl mx-auto"}>
            {hasSearched ? (
              <div className="w-full bg-white min-h-screen">
                {/* Top Search Bar */}
                <div className="bg-white border-b border-gray-200 p-4 sticky top-0 z-20">
                  <div className="flex items-center justify-between gap-4">
                    <div className="relative flex-1 max-w-2xl">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-gray-500" />
                      </div>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search dark web threats and onion sites..."
                        className="w-full pl-10 pr-3 py-2.5 bg-white border-2 border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 shadow-sm"
                        onKeyPress={(e) => {
                          if (e.key === "Enter") {
                            handleSearch()
                          }
                        }}
                      />
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                        <Button
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700 text-white rounded-md px-4 py-1 text-sm"
                          onClick={handleSearch}
                        >
                          Search
                        </Button>
                      </div>
                    </div>

                  </div>

                  <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-3 max-w-lg ml-auto mt-4 bg-purple-100 border border-purple-200">
                      <TabsTrigger
                        value="results"
                        className="data-[state=active]:bg-purple-600 data-[state=active]:text-white text-purple-700 hover:bg-purple-200"
                      >
                        Search Results
                      </TabsTrigger>
                      <TabsTrigger
                        value="history"
                        className="data-[state=active]:bg-purple-600 data-[state=active]:text-white text-purple-700 hover:bg-purple-200"
                      >
                        Search History
                      </TabsTrigger>
                      <TabsTrigger
                        value="professional-report"
                        className="data-[state=active]:bg-purple-600 data-[state=active]:text-white text-purple-700 hover:bg-purple-200"
                      >
                        Professional Report
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="results">
                      {/* Main Content Area */}
                      <div className="flex gap-6 p-6">
                        {/* Left Sidebar - Filters */}
                        <div className="w-64 bg-white border border-gray-200 rounded-lg p-4 h-fit">
                          <div className="flex items-center gap-2 mb-4">
                            <Filter className="w-5 h-5 text-gray-600" />
                            <h3 className="font-semibold text-gray-900">Filters</h3>
                          </div>

                          <div className="space-y-6">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-3">Category</label>
                              <div className="space-y-2">
                                {["all", "safe", "news", "social media", "marketplace", "fraud", "hacking"].map(
                                  (category) => (
                                    <button
                                      key={category}
                                      onClick={() => setSelectedCategory(category)}
                                      className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                                        selectedCategory === category
                                          ? "bg-purple-100 text-purple-800 border border-purple-200"
                                          : "bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100"
                                      }`}
                                    >
                                      {category === "all"
                                        ? "All Categories"
                                        : category.charAt(0).toUpperCase() + category.slice(1)}
                                    </button>
                                  ),
                                )}
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-3">Threat Level</label>
                              <div className="space-y-2">
                                {["all", "low", "medium", "high", "critical"].map((level) => (
                                  <button
                                    key={level}
                                    onClick={() => setSelectedThreatLevel(level)}
                                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center justify-between ${
                                      selectedThreatLevel === level
                                        ? "bg-purple-100 text-purple-800 border border-purple-200"
                                        : "bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100"
                                    }`}
                                  >
                                    <span className="flex items-center gap-2">
                                      {level !== "all" && getThreatLevelIcon(level)}
                                      {level === "all" ? "All Levels" : level.charAt(0).toUpperCase() + level.slice(1)}
                                    </span>
                                    {level !== "all" && (
                                      <div
                                        className={`w-2 h-2 rounded-full ${
                                          level === "low"
                                            ? "bg-green-500"
                                            : level === "medium"
                                              ? "bg-yellow-500"
                                              : level === "high"
                                                ? "bg-orange-500"
                                                : "bg-red-500"
                                        }`}
                                      />
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Center - Results Table (virtualized for large lists) */}
                        <div className="flex-1">
                          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                              <h2 className="text-lg font-semibold text-gray-900">
                                Threat Intelligence Results for "{searchQuery}"
                              </h2>
                              <p className="text-sm text-gray-600 mt-1">
                                {filteredResults.length} sites found •{" "}
                                {
                                  filteredResults.filter(
                                    (r) => r.threatLevel === "Critical" || r.threatLevel === "High",
                                  ).length
                                }{" "}
                                high-risk threats detected
                              </p>
                            </div>
                            <div className="overflow-x-auto">
                              {filteredResults.length > 200 ? (
                                <div className="w-full" style={{ height: 600 }}>
                                  <div className="bg-purple-50 border-b border-purple-200 hidden md:grid md:grid-cols-[auto_200px_180px_160px] md:gap-4 px-6 py-3 text-xs font-medium text-purple-700 uppercase tracking-wider">
                                    <div>Onion Link</div>
                                    <div>Category</div>
                                    <div>Threat Level</div>
                                    <div>Actions</div>
                                  </div>
                                  <AutoSizer>
                                    {({ height, width }) => (
                                      <List
                                        height={Math.max(200, Math.min(800, height))}
                                        width={width}
                                        itemCount={filteredResults.length}
                                        itemSize={104}
                                        itemKey={(index) => String(filteredResults[index]?.id ?? index)}
                                      >
                                        {({ index, style }) => {
                                          const result = filteredResults[index]
                                          return (
                                            <div style={style} key={result.id} className="border-b border-purple-100">
                                              <div className="grid grid-cols-1 md:grid-cols-[auto_200px_180px_160px] gap-4 px-6 py-4 items-start hover:bg-purple-50">
                                                <div className="min-w-0">
                                                  <div className="text-sm font-medium text-gray-900 truncate">{result.title}</div>
                                                  <div className="text-sm text-blue-600 font-mono truncate whitespace-nowrap overflow-hidden">{result.onionLink}</div>
                                                  <div className="text-sm text-gray-500 truncate whitespace-nowrap overflow-hidden">{result.description}</div>
                                                  <div className="text-xs text-gray-400 mt-1">Last seen: {result.lastSeen}</div>
                                                </div>
                                                <div className="md:px-6 md:py-1">
                                                  {(["High","Critical"].includes(result.threatLevel)) && result.category.toLowerCase() === 'safe' ? (
                                                    <Badge className={`${getThreatLevelColor('critical')} border`}>Not safe</Badge>
                                                  ) : (
                                                    <Badge className={`${getCategoryColor(result.category)} border`}>{result.category}</Badge>
                                                  )}
                                                </div>
                                                <div className="md:px-6 md:py-1">
                                                  <Badge className={`${getThreatLevelColor(result.threatLevel)} border flex items-center gap-1`}>
                                                    {getThreatLevelIcon(result.threatLevel)}
                                                    {result.threatLevel}
                                                  </Badge>
                                                </div>
                                                <div className="md:px-6 md:py-1">
                                                  <div className="flex items-center gap-2">
                                                    <a
                                                      href={`/onion?url=${encodeURIComponent(result.onionLink)}&mode=${encodeURIComponent(connectionType === 'proxy' ? 'proxy' : 'direct')}`}
                                                      target="_blank"
                                                      rel="noreferrer"
                                                    >
                                                      <Button size="sm" variant="outline" className="text-purple-600 border-purple-200 hover:bg-purple-50 bg-transparent">
                                                        <ExternalLink className="w-4 h-4 mr-1" />
                                                        Open Site
                                                      </Button>
                                                    </a>
                                                    <Button
                                                      size="sm"
                                                      variant="outline"
                                                      className="text-red-600 border-red-200 hover:bg-red-50 bg-transparent"
                                                      onClick={() => generateProfessionalReport(result)}
                                                    >
                                                      <FileText className="w-4 h-4 mr-1" />
                                                      Summary
                                                    </Button>
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          )
                                        }}
                                      </List>
                                    )}
                                  </AutoSizer>
                                </div>
                              ) : (
                                <table className="w-full">
                                  <thead className="bg-purple-50 border-b border-purple-200">
                                    <tr>
                                      <th className="px-6 py-3 text-left text-xs font-medium text-purple-700 uppercase tracking-wider">
                                        Onion Link
                                      </th>
                                      <th className="px-6 py-3 text-left text-xs font-medium text-purple-700 uppercase tracking-wider">
                                        Category
                                      </th>
                                      <th className="px-6 py-3 text-left text-xs font-medium text-purple-700 uppercase tracking-wider">
                                        Threat Level
                                      </th>
                                      <th className="px-6 py-3 text-left text-xs font-medium text-purple-700 uppercase tracking-wider">
                                        Actions
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="bg-white divide-y divide-purple-100">
                                    {filteredResults.map((result) => (
                                      <tr key={result.id} className="hover:bg-purple-50">
                                        <td className="px-6 py-4">
                                          <div>
                                            <div className="text-sm font-medium text-gray-900">{result.title}</div>
                                            <div className="text-sm text-blue-600 font-mono">{result.onionLink}</div>
                                            <div className="text-sm text-gray-500">{result.description}</div>
                                            <div className="text-xs text-gray-400 mt-1">Last seen: {result.lastSeen}</div>
                                          </div>
                                        </td>
                                        <td className="px-6 py-4">
                                          {(["High","Critical"].includes(result.threatLevel)) && result.category.toLowerCase() === 'safe' ? (
                                            <Badge className={`${getThreatLevelColor('critical')} border`}>Not safe</Badge>
                                          ) : (
                                            <Badge className={`${getCategoryColor(result.category)} border`}>{result.category}</Badge>
                                          )}
                                        </td>
                                        <td className="px-6 py-4">
                                          <Badge className={`${getThreatLevelColor(result.threatLevel)} border flex items-center gap-1`}>
                                            {getThreatLevelIcon(result.threatLevel)}
                                            {result.threatLevel}
                                          </Badge>
                                        </td>
                                        <td className="px-6 py-4">
                                          <div className="flex items-center gap-2">
                                            <a
                                              href={`/onion?url=${encodeURIComponent(result.onionLink)}&mode=${encodeURIComponent(connectionType === 'proxy' ? 'proxy' : 'direct')}`}
                                              target="_blank"
                                              rel="noreferrer"
                                            >
                                              <Button size="sm" variant="outline" className="text-purple-600 border-purple-200 hover:bg-purple-50 bg-transparent">
                                                <ExternalLink className="w-4 h-4 mr-1" />
                                                Open Site
                                              </Button>
                                            </a>
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              className="text-red-600 border-red-200 hover:bg-red-50 bg-transparent"
                                              onClick={() => generateProfessionalReport(result)}
                                            >
                                              <FileText className="w-4 h-4 mr-1" />
                                              Summary
                                            </Button>
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right Sidebar - Info Panel */}
                        <div className="w-80 space-y-4">
                          <Card className="bg-white border border-gray-200">
                            <CardHeader className="pb-3">
                              <CardTitle className="flex items-center gap-2 text-gray-900">
                                <Info className="w-5 h-5 text-blue-600" />
                                Search Summary
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Total Results:</span>
                                <span className="text-sm font-medium text-gray-900">{filteredResults.length}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Critical:</span>
                                <span className="text-sm font-medium text-red-700">
                                  {filteredResults.filter((r) => r.threatLevel === "Critical").length}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">High:</span>
                                <span className="text-sm font-medium text-orange-600">
                                  {filteredResults.filter((r) => r.threatLevel === "High").length}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Medium:</span>
                                <span className="text-sm font-medium text-yellow-600">
                                  {filteredResults.filter((r) => r.threatLevel === "Medium").length}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Safe:</span>
                                <span className="text-sm font-medium text-green-600">
                                  {filteredResults.filter((r) => r.threatLevel === "Low").length}
                                </span>
                              </div>
                            </CardContent>
                          </Card>

                          <Card className="bg-white border border-gray-200">
                            <CardHeader className="pb-3">
                              <CardTitle className="flex items-center gap-2 text-gray-900">
                                <ShieldCheck className="w-5 h-5 text-green-600" />
                                Security Tips
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                              <div className="text-sm text-gray-600 space-y-2">
                                <p>• Never download files from untrusted onion sites</p>
                                <p>• Use additional VPN protection for high-risk browsing</p>
                                <p>• Report suspicious sites to authorities</p>
                                <p>• Keep your Tor browser updated</p>
                                <p>• Avoid entering personal information</p>
                              </div>
                            </CardContent>
                          </Card>

                          <Card className="bg-white border border-gray-200">
                            <CardHeader className="pb-3">
                              <CardTitle className="flex items-center gap-2 text-gray-900">
                                <AlertTriangle className="w-5 h-5 text-orange-600" />
                                Threat Alerts
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                              <div className="text-sm space-y-2">
                                <div className="p-2 bg-red-50 border border-red-200 rounded">
                                  <p className="text-red-800 font-medium">
                                    Critical: {filteredResults.filter((r) => r.threatLevel === "Critical").length} sites detected
                                  </p>
                                </div>
                                <div className="p-2 bg-orange-50 border border-orange-200 rounded">
                                  <p className="text-orange-800 font-medium">
                                    High: {filteredResults.filter((r) => r.threatLevel === "High").length} services identified
                                  </p>
                                </div>
                                <div className="p-2 bg-yellow-50 border border-yellow-200 rounded">
                                  <p className="text-yellow-800 font-medium">
                                    Medium: {filteredResults.filter((r) => r.threatLevel === "Medium").length} sites flagged
                                  </p>
                                </div>
                                <div className="p-2 bg-green-50 border border-green-200 rounded">
                                  <p className="text-green-800 font-medium">
                                    Safe: {filteredResults.filter((r) => r.threatLevel === "Low").length} sites
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="history">
                      <div className="p-6">
                        <Card className="bg-white border border-gray-200">
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-gray-900">
                              <Clock className="w-5 h-5 text-blue-600" />
                              Search History & Logs
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            {searchHistory.length === 0 ? (
                              <p className="text-purple-500 text-center py-8">No search history yet</p>
                            ) : (
                              <div className="space-y-3">
                                {searchHistory.map((entry) => (
                                  <div
                                    key={entry.id}
                                    className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-200"
                                  >
                                    <div>
                                      <div className="font-medium text-purple-800">"{entry.query}"</div>
                                      <div className="text-sm text-purple-600">{entry.resultsCount} results found</div>
                                    </div>
                                    <div className="text-sm text-purple-500">{entry.timestamp}</div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      </div>
                    </TabsContent>

                    <TabsContent value="professional-report">
                      <div className="p-6">
                        <ProfessionalReport 
                          searchResults={searchResults}
                          onGenerateReport={(reportData) => {
                            setReportData(reportData)
                            setShowProfessionalReport(true)
                          }}
                        />
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
            ) : (
              <Card className="backdrop-blur-sm shadow-2xl bg-gradient-to-br from-purple-950/60 to-black/50 border-purple-800/60 shadow-purple-950/40">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Shield className="w-5 h-5 text-purple-500" />
                    Tor Network Connected
                    {connectionType && (
                      <Badge className="ml-2 bg-gradient-to-r from-purple-800 to-purple-700 text-white">
                        {connectionType === "direct" ? "Direct Tor" : "Tor + Proxy"}
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="text-center py-8">
                    <div className="w-24 h-24 bg-gradient-to-br from-purple-800/40 to-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-700/20">
                      <Globe className="w-12 h-12 text-white" />
                    </div>
                    <h2 className="text-3xl font-bold text-white mb-2">Anonymous Connection Active</h2>
                    <p className="text-purple-300 max-w-md mx-auto">
                      Your connection is secure and your browsing activity is protected by the Tor network
                      {connectionType === "proxy" && " with additional proxy routing"}.
                    </p>
                  </div>

                  {/* DuckDuckGo-style search bar */}
                  <div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Search className="h-5 w-5 text-gray-500" />
                      </div>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search the web anonymously..."
                        className="w-full pl-12 pr-4 py-4 bg-white/95 border-2 border-purple-300/60 rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 backdrop-blur-sm shadow-xl shadow-purple-900/20 transition-all duration-300 hover:shadow-purple-800/30 hover:border-purple-400/80"
                        onKeyPress={(e) => {
                          if (e.key === "Enter") {
                            handleSearch()
                          }
                        }}
                      />
                      <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                        <Button
                          size="sm"
                          className="bg-gradient-to-r from-purple-700 to-purple-600 hover:from-purple-600 hover:to-purple-500 text-white rounded-full px-6 shadow-lg shadow-purple-600/30"
                          onClick={handleSearch}
                        >
                          Search
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-purple-900 text-white p-2 z-30">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center">
            <span className="text-xs">© 2025 Dark Web Threat Intelligence Crawler | All Rights Reserved</span>
          </div>
          {isConnected && (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs font-medium">Runtime: {runtime}</span>
            </div>
          )}
        </div>
      </div>


      {/* Professional Report Modal */}
      <Dialog open={showReportModal} onOpenChange={setShowReportModal}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto bg-white text-gray-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-red-600" />
              {(isGeneratingReport || reportData?.singleSite) ? 'Site Summary' : 'Professional Threat Intelligence Report'}
            </DialogTitle>
          </DialogHeader>

          {isGeneratingReport ? (
            <div className="space-y-6 py-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                  <FileText className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Generating Site Summary</h3>
                <p className="text-gray-600">Please wait while we compile the single-site intelligence summary...</p>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Summary Generation Progress</span>
                  <span className="text-gray-600">{Math.round(reportProgress)}%</span>
                </div>
                <Progress value={reportProgress} className="h-3">
                  <div
                    className="h-full bg-gradient-to-r from-red-500 to-red-600 rounded-full transition-[width] duration-300"
                    style={{ width: `${reportProgress}%` }}
                  />
                </Progress>
              </div>
            </div>
          ) : reportData ? (
            <div className="space-y-6">
              {/* Report Header */}
              <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 rounded-lg p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      {reportData.report?.title || 'Threat Intelligence Report'}
                    </h2>
                    <p className="text-gray-700 mt-1">Report ID: {reportData.report?.reportId || reportData.id}</p>
                    <p className="text-sm text-gray-600">Generated: {new Date(reportData.report?.generatedDate || reportData.generatedAt).toLocaleString()}</p>
                    {reportData.report?.organization && (
                      <p className="text-sm text-gray-600">Organization: {reportData.report.organization}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <Badge className={`${getThreatLevelColor(reportData.target?.threatLevel || reportData.report?.websites?.[0]?.threatLevel || 'Low')} border text-lg px-4 py-2`}>
                      {getThreatLevelIcon(reportData.target?.threatLevel || reportData.report?.websites?.[0]?.threatLevel || 'Low')}
                      {reportData.target?.threatLevel || reportData.report?.websites?.[0]?.threatLevel || 'Low'} Risk
                    </Badge>
                  </div>
                </div>
              </div>
              {reportData.singleSite && (reportData.report?.websites?.[0] || reportData.target) ? (
                (() => {
                  const w = reportData.report?.websites?.[0] || {
                    name: reportData.target?.title,
                    onionUrl: reportData.target?.onionLink,
                    contentCategories: reportData.target?.category ? [reportData.target.category] : [],
                    threatLevel: reportData.target?.threatLevel || 'Low',
                    status: reportData.target?.status || 'unknown',
                    description: reportData.target?.description || 'No description available',
                    firstSeen: reportData.target?.firstSeen || 'Unknown',
                    lastSeen: reportData.target?.lastSeen || 'Unknown',
                    hosting: reportData.target?.hostingCountry || 'Unknown',
                    technology: reportData.target?.technology || 'Unknown',
                    hostingDetails: reportData.target?.hostingDetails,
                    threatActorProfiles: reportData.target?.threatActorProfiles || [],
                    lawEnforcementRelevance: reportData.target?.lawEnforcementRelevance,
                    recommendedActions: reportData.recommendations || []
                  } as any
                  return (
                    <div className="border rounded-lg p-6 bg-white space-y-6">
                      <h3 className="text-xl font-semibold text-gray-900">Case File 1: {w.name}</h3>

                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Basic Information</h4>
                        <div className="space-y-1 text-sm">
                          <div>
                            <span className="font-medium">Onion URL:</span>{' '}
                            {w.onionUrl ? (
                              <a href={w.onionUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-mono break-all">{w.onionUrl}</a>
                            ) : (
                              <span className="text-gray-700">N/A</span>
                            )}
                          </div>
                          <div>
                            <span className="font-medium">Category:</span>{' '}
                            {(w.contentCategories || []).join(', ') || 'Unknown'}
                          </div>
                          <div>
                            <span className="font-medium">Threat Level:</span>{' '}
                            <Badge className={`${getThreatLevelColor(w.threatLevel)} border`}>{w.threatLevel}</Badge>
                          </div>
                          <div>
                            <span className="font-medium">Status:</span>{' '}{w.status}
                          </div>
                          <div>
                            <span className="font-medium">Description:</span>{' '}{w.description}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Timeline</h4>
                          <div><span className="font-medium">First Seen:</span> {w.firstSeen}</div>
                          <div><span className="font-medium">Last Active:</span> {w.lastSeen}</div>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Hosting / Tech</h4>
                          <div><span className="font-medium">Hosting:</span> {w.hosting || 'Unknown'}</div>
                          <div><span className="font-medium">Technology:</span> {w.technology || 'Unknown'}</div>
                        </div>
                      </div>

                      {w.hostingDetails && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
                          <h4 className="font-medium text-blue-800 mb-3">Hosting Details</h4>
                          <div className="grid grid-cols-2 gap-3">
                            <div><span className="font-medium">Provider:</span> {w.hostingDetails.provider || 'Unknown'}</div>
                            <div><span className="font-medium">Uptime:</span> {w.hostingDetails.uptime || 'Unknown'}</div>
                            <div><span className="font-medium">Location:</span> {w.hostingDetails.location || 'Unknown'}</div>
                            {w.hostingDetails.notes && (<div className="col-span-2"><span className="font-medium">Notes:</span> {w.hostingDetails.notes}</div>)}
                          </div>
                        </div>
                      )}

                      {Array.isArray(w.threatActorProfiles) && w.threatActorProfiles.length > 0 && (
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                          <h4 className="font-medium text-orange-800 mb-3">Threat Actor Profiles</h4>
                          <div className="space-y-3">
                            {w.threatActorProfiles.map((actor: any, idx: number) => (
                              <div key={idx} className="bg-white border border-orange-200 rounded p-3 text-sm">
                                <div className="grid grid-cols-2 gap-2">
                                  <div><span className="font-medium">Alias:</span> {actor.alias}</div>
                                  <div><span className="font-medium">Reputation Score:</span> {actor.reputationScore}/100</div>
                                  <div><span className="font-medium">Active Since:</span> {actor.activeSince}</div>
                                  <div><span className="font-medium">Specialties:</span> {(actor.specialties || []).join(', ')}</div>
                                </div>
                                {actor.description && <p className="text-gray-700 mt-2">{actor.description}</p>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-medium text-gray-900 mb-2">Screenshots</h4>
                        <p className="text-sm text-gray-500 italic">Screenshots not available</p>
                      </div>

                      {w.lawEnforcementRelevance && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <h4 className="font-medium text-red-800 mb-3">Law Enforcement Relevance</h4>
                          <div className="text-sm space-y-2">
                            <div>
                              <span className="font-medium">Priority:</span>{' '}
                              <Badge className={`${getThreatLevelColor(w.lawEnforcementRelevance.priority)} border`}>
                                {w.lawEnforcementRelevance.priority}
                              </Badge>
                            </div>
                            {Array.isArray(w.lawEnforcementRelevance.reasons) && w.lawEnforcementRelevance.reasons.length > 0 && (
                              <div>
                                <span className="font-medium">Reasons:</span>
                                <ul className="list-disc list-inside ml-4 mt-1">
                                  {w.lawEnforcementRelevance.reasons.map((r: string, i: number) => <li key={i}>{r}</li>)}
                                </ul>
                              </div>
                            )}
                            <div>
                              <span className="font-medium">Evidence Types:</span>{' '}{(w.lawEnforcementRelevance.evidenceTypes || []).join(', ')}
                            </div>
                            {Array.isArray(w.lawEnforcementRelevance.jurisdiction) && w.lawEnforcementRelevance.jurisdiction.length > 0 && (
                              <div>
                                <span className="font-medium">Jurisdiction:</span>{' '}{w.lawEnforcementRelevance.jurisdiction.join(', ')}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Recommended Actions</h4>
                        <ul className="list-disc list-inside text-sm space-y-1">
                          {(w.recommendedActions && w.recommendedActions.length
                            ? w.recommendedActions
                            : [
                                'Active monitoring and surveillance',
                                'Evidence collection and preservation',
                                'Coordinate with relevant law enforcement agencies',
                                'Trace cryptocurrency transactions',
                                'Monitor for new vendor registrations',
                              ]).map((a: string, i: number) => (
                                <li key={i}>{a}</li>
                              ))}
                        </ul>
                      </div>
                    </div>
                  )
                })()
              ) : (
              /* Target Information (fallback layout) */
              <Card className="border border-gray-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-gray-900">
                    <Shield className="w-5 h-5 text-blue-600" />
                    Target Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {reportData.report?.websites?.[0] ? (
                    // Comprehensive report data
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-gray-600">Onion URL (Clickable)</label>
                          <a 
                            href={reportData.report.websites[0].onionUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm font-mono text-blue-600 bg-blue-50 p-2 rounded border block hover:bg-blue-100 transition-colors"
                          >
                            {reportData.report.websites[0].onionUrl}
                          </a>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Title</label>
                          <p className="text-sm text-gray-900">{reportData.report.websites[0].name}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Category</label>
                          <div className="flex flex-wrap gap-1">
                            {reportData.report.websites[0].contentCategories?.map((cat: string, idx: number) => (
                              <Badge key={idx} className={`${getCategoryColor(cat)} border`}>{cat}</Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Threat Level</label>
                          <Badge className={`${getThreatLevelColor(reportData.report.websites[0].threatLevel)} border`}>
                            {reportData.report.websites[0].threatLevel}
                          </Badge>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">First Seen</label>
                          <p className="text-sm text-gray-900">{reportData.report.websites[0].firstSeen}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Last Active</label>
                          <p className="text-sm text-gray-900">{reportData.report.websites[0].lastSeen}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Hosting</label>
                          <p className="text-sm text-gray-900">{reportData.report.websites[0].hosting}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Technology</label>
                          <p className="text-sm text-gray-900">{reportData.report.websites[0].technology}</p>
                        </div>
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium text-gray-600">Description</label>
                        <p className="text-sm text-gray-900 bg-gray-50 p-3 rounded border">{reportData.report.websites[0].description}</p>
                      </div>

                      {/* Hosting Details */}
                      {reportData.report.websites[0].hostingDetails && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <h4 className="font-medium text-blue-800 mb-3">Hosting Details</h4>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="font-medium">Provider:</span> {reportData.report.websites[0].hostingDetails.provider}
                            </div>
                            <div>
                              <span className="font-medium">Uptime:</span> {reportData.report.websites[0].hostingDetails.uptime}
                            </div>
                            <div>
                              <span className="font-medium">Location:</span> {reportData.report.websites[0].hostingDetails.location}
                            </div>
                            <div>
                              <span className="font-medium">Notes:</span> {reportData.report.websites[0].hostingDetails.notes}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Threat Actor Profiles */}
                      {reportData.report.websites[0].threatActorProfiles?.length > 0 && (
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                          <h4 className="font-medium text-orange-800 mb-3">Threat Actor Profiles</h4>
                          <div className="space-y-3">
                            {reportData.report.websites[0].threatActorProfiles.map((actor: any, idx: number) => (
                              <div key={idx} className="bg-white border border-orange-200 rounded p-3">
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <div><span className="font-medium">Alias:</span> {actor.alias}</div>
                                  <div><span className="font-medium">Reputation:</span> {actor.reputationScore}/100</div>
                                  <div><span className="font-medium">Active Since:</span> {actor.activeSince}</div>
                                  <div><span className="font-medium">Specialties:</span> {actor.specialties?.join(', ')}</div>
                                  {actor.pgpKey && <div><span className="font-medium">PGP Key:</span> {actor.pgpKey}</div>}
                                </div>
                                <p className="text-sm text-gray-600 mt-2">{actor.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Law Enforcement Relevance */}
                      {reportData.report.websites[0].lawEnforcementRelevance && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <h4 className="font-medium text-red-800 mb-3">Law Enforcement Relevance</h4>
                          <div className="space-y-2 text-sm">
                            <div>
                              <span className="font-medium">Priority:</span> 
                              <Badge className={`ml-2 ${getThreatLevelColor(reportData.report.websites[0].lawEnforcementRelevance.priority)}`}>
                                {reportData.report.websites[0].lawEnforcementRelevance.priority}
                              </Badge>
                            </div>
                            <div>
                              <span className="font-medium">Reasons:</span>
                              <ul className="list-disc list-inside ml-4 mt-1">
                                {reportData.report.websites[0].lawEnforcementRelevance.reasons?.map((reason: string, idx: number) => (
                                  <li key={idx}>{reason}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <span className="font-medium">Evidence Types:</span> {reportData.report.websites[0].lawEnforcementRelevance.evidenceTypes?.join(', ')}
                            </div>
                            {reportData.report.websites[0].lawEnforcementRelevance.jurisdiction && (
                              <div>
                                <span className="font-medium">Jurisdiction:</span> {reportData.report.websites[0].lawEnforcementRelevance.jurisdiction.join(', ')}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Screenshots */}
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-medium text-gray-900 mb-3">Screenshots</h4>
                        {reportData.report.websites[0].screenshots?.length > 0 ? (
                          <div className="grid grid-cols-2 gap-2">
                            {reportData.report.websites[0].screenshots.map((screenshot: string, idx: number) => (
                              <img key={idx} src={screenshot} alt="Screenshot" className="w-full h-32 object-cover rounded border" />
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 italic">Screenshots not available at this time</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    // Fallback to simple report data
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-600">Onion Link</label>
                        <p className="text-sm font-mono text-blue-600 bg-blue-50 p-2 rounded border">{reportData.target?.onionLink}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Title</label>
                        <p className="text-sm text-gray-900">{reportData.target?.title}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Category</label>
                        <Badge className={`${getCategoryColor(reportData.target?.category)} border`}>{reportData.target?.category}</Badge>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Last Seen</label>
                        <p className="text-sm text-gray-900">{reportData.target?.lastSeen}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              )}

              {/* Security Analysis */}
              <Card className={`${reportData?.singleSite ? 'bg-gray-900 border border-gray-700 text-gray-100' : 'border border-gray-200'}`}>
                <CardHeader>
                  <CardTitle className={`flex items-center gap-2 ${reportData?.singleSite ? 'text-gray-100' : 'text-gray-900'}`}>
                    <AlertTriangle className="w-5 h-5 text-orange-600" />
                    Security Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-red-500">{reportData.analysis?.riskScore || 'N/A'}</div>
                      <div className={`text-sm ${reportData?.singleSite ? 'text-gray-300' : 'text-gray-700'}`}>Risk Score</div>
                    </div>
                    <div className="text-center">
                      <div className={`text-lg font-semibold ${reportData?.singleSite ? 'text-gray-100' : 'text-gray-900'}`}>{reportData.analysis?.threatVector || 'Unknown'}</div>
                      <div className={`text-sm ${reportData?.singleSite ? 'text-gray-300' : 'text-gray-700'}`}>Threat Vector</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-green-400">{reportData.analysis?.confidenceLevel || 'Low'}</div>
                      <div className={`text-sm ${reportData?.singleSite ? 'text-gray-300' : 'text-gray-700'}`}>Confidence</div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className={`font-medium mb-2 ${reportData?.singleSite ? 'text-gray-100' : 'text-gray-900'}`}>Threat Indicators</h4>
                    <div className="space-y-2">
                      {(reportData.analysis?.indicators || []).map((indicator: string, index: number) => (
                        <div key={index} className={`flex items-center gap-2 text-sm ${reportData?.singleSite ? 'text-gray-200' : ''}`}>
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          <span className={`${reportData?.singleSite ? 'text-gray-200' : 'text-gray-700'}`}>{indicator}</span>
                        </div>
                      ))}
                      {(!reportData.analysis?.indicators || reportData.analysis.indicators.length === 0) && (
                        <div className={`text-sm italic ${reportData?.singleSite ? 'text-gray-400' : 'text-gray-500'}`}>No specific threat indicators identified</div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Recommendations */}
              <Card className={`${reportData?.singleSite ? 'bg-gray-900 border border-gray-700 text-gray-100' : 'border border-gray-200'}`}>
                <CardHeader>
                  <CardTitle className={`flex items-center gap-2 ${reportData?.singleSite ? 'text-gray-100' : 'text-gray-900'}`}>
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    Recommended Actions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {(reportData.report?.websites?.[0]?.recommendedActions || reportData.recommendations || []).map((recommendation: string, index: number) => (
                      <div key={index} className={`flex items-start gap-3 p-3 rounded-lg ${reportData?.singleSite ? 'bg-green-900/30 border border-green-700' : 'bg-green-50 border border-green-200'}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${reportData?.singleSite ? 'bg-green-600' : 'bg-green-500'}`}>
                          <span className="text-white text-xs font-bold">{index + 1}</span>
                        </div>
                        <p className={`text-sm ${reportData?.singleSite ? 'text-gray-200' : 'text-gray-700'}`}>{recommendation}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Export Options */}
              <Card className={`${reportData?.singleSite ? 'bg-gray-900 border border-gray-700 text-gray-100' : 'border border-gray-200'}`}>
                <CardHeader>
                  <CardTitle className={`flex items-center gap-2 ${reportData?.singleSite ? 'text-gray-100' : 'text-gray-900'}`}>
                    <Download className={`w-5 h-5 ${reportData?.singleSite ? 'text-purple-400' : 'text-purple-600'}`} />
                    Export Report
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap items-center gap-3">
                    {reportData.htmlReport && (
                      <Button
                        onClick={() => {
                          const blob = new Blob([reportData.htmlReport], { type: 'text/html' })
                          const url = URL.createObjectURL(blob)
                          const a = document.createElement('a')
                          a.href = url
                          a.download = `threat-intelligence-report-${Date.now()}.html`
                          document.body.appendChild(a)
                          a.click()
                          document.body.removeChild(a)
                          URL.revokeObjectURL(url)
                        }}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download HTML
                      </Button>
                    )}
                    <Button
                      onClick={exportReportToPDF}
                      disabled={isGeneratingPDF}
                      className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
                    >
                      {isGeneratingPDF ? (
                        <>
                          <div className="w-4 h-4 mr-2 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Generating PDF...
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4 mr-2" />
                          Download PDF
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={exportReportToJSON}
                      variant="outline"
                      className={`${reportData?.singleSite ? 'border-blue-400 text-blue-300 hover:bg-blue-900/30' : 'border-blue-600 text-blue-600 hover:bg-blue-50'}`}
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Export JSON
                    </Button>
                    <Button
                      onClick={printReport}
                      variant="outline"
                      className={`${reportData?.singleSite ? 'border-gray-500 text-gray-200 hover:bg-gray-800/50' : 'border-gray-600 text-gray-600 hover:bg-gray-50'}`}
                    >
                      <Printer className="w-4 h-4 mr-2" />
                      Print Report
                    </Button>
                    <Button
                      variant="outline"
                      className={`${reportData?.singleSite ? 'border-green-500 text-green-300 hover:bg-green-900/30' : 'border-green-600 text-green-600 hover:bg-green-50'}`}
                    >
                      <Share2 className="w-4 h-4 mr-2" />
                      Share Report
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setShowReportModal(false)}>
                  Close
                </Button>
                <Button className="bg-red-600 hover:bg-red-700 text-white">
                  <Flag className="w-4 h-4 mr-2" />
                  Report to Authorities
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export { TorBrowserInterface }
export default TorBrowserInterface
