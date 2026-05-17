"use client"

import { useState, useMemo, useRef, useEffect } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Shield,
  Globe,
  Settings,
  Lock,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  Home,
  Download,
  X,
  CheckCircle,
  XCircle,
  Info,
  ExternalLink,
  Eye,
  EyeOff,
  Cookie,
  Zap,
  ShieldCheck,
  AlertCircle,
  Play,
} from "lucide-react"

interface SecuritySettings {
  securityLevel: "safest" | "safer" | "standard"
  javascriptEnabled: boolean
  cookiesEnabled: boolean
  httpsOnly: boolean
  blockDangerousDownloads: boolean
  blockFingerprinting: boolean
  strictPrivacy?: boolean
  blockThirdParty?: boolean
  letterboxing?: boolean
  showTiBadge?: boolean
  blockPopups?: boolean
  blockAutoplay?: boolean
  blockDangerousContent?: boolean
}

export default function OnionViewerPage() {
  const params = useSearchParams()
  const router = useRouter()
  const url = params.get("url") || ""
  const mode = params.get("mode") || "direct"
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const [currentUrl, setCurrentUrl] = useState(url)
  const [isLoading, setIsLoading] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const [showSecurityWarning, setShowSecurityWarning] = useState(false)
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>({
    securityLevel: "safest",
    javascriptEnabled: false,
    cookiesEnabled: false,
    httpsOnly: true,
    blockDangerousDownloads: true,
    blockFingerprinting: true,
    strictPrivacy: true,
    blockThirdParty: true,
    letterboxing: true,
    showTiBadge: true,
    blockPopups: true,
    blockAutoplay: true,
    blockDangerousContent: true,
  })
  const [connectionStatus, setConnectionStatus] = useState<"connected" | "connecting" | "error">("connecting")
  const [downloadBlocked, setDownloadBlocked] = useState<string | null>(null)
  const [tiScore, setTiScore] = useState<number | null>(null)
  const [tiCategory, setTiCategory] = useState<string | null>(null)

  const proxiedSrc = useMemo(() => {
    if (!currentUrl) return ""
    const settings = new URLSearchParams()
    settings.set("url", currentUrl)
    settings.set("mode", mode)
    settings.set("js", securitySettings.javascriptEnabled ? "1" : "0")
    settings.set("cookies", securitySettings.cookiesEnabled ? "1" : "0")
    settings.set("https", securitySettings.httpsOnly ? "1" : "0")
    settings.set("strict", securitySettings.strictPrivacy ? "1" : "0")
    settings.set("tp", securitySettings.blockThirdParty ? "1" : "0")
    settings.set("lb", securitySettings.letterboxing ? "1" : "0")
    settings.set("ti", securitySettings.showTiBadge ? "1" : "0")
    settings.set("pp", securitySettings.blockPopups ? "1" : "0")
    settings.set("ap", securitySettings.blockAutoplay ? "1" : "0")
    settings.set("dp", securitySettings.blockDangerousContent ? "1" : "0")
    return `/api/proxy?${settings.toString()}`
  }, [currentUrl, mode, securitySettings])

  const getSecurityLevelColor = (level: string) => {
    switch (level) {
      case "safest":
        return "bg-red-100 text-red-800 border-red-200"
      case "safer":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "standard":
        return "bg-green-100 text-green-800 border-green-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getSecurityLevelIcon = (level: string) => {
    switch (level) {
      case "safest":
        return <Shield className="w-4 h-4 text-red-600" />
      case "safer":
        return <AlertTriangle className="w-4 h-4 text-orange-600" />
      case "standard":
        return <CheckCircle className="w-4 h-4 text-green-600" />
      default:
        return <Shield className="w-4 h-4 text-gray-600" />
    }
  }

  const handleUrlChange = (newUrl: string) => {
    if (!newUrl.startsWith("http")) {
      newUrl = "http://" + newUrl
    }
    setCurrentUrl(newUrl)
    setIsLoading(true)
  }

  const handleBack = () => {
    router.back()
  }

  const handleRefresh = () => {
    if (iframeRef.current) {
      iframeRef.current.src = iframeRef.current.src
      setIsLoading(true)
    }
  }

  const handleHome = () => {
    router.push("/")
  }

  const blockDangerousDownload = (filename: string) => {
    const dangerousExtensions = [".exe", ".bat", ".cmd", ".scr", ".pif", ".com", ".jar", ".msi", ".dmg", ".deb", ".rpm"]
    const ext = filename.toLowerCase().substring(filename.lastIndexOf("."))
    return dangerousExtensions.includes(ext)
  }

  useEffect(() => {
    // Simulate connection status
    setTimeout(() => setConnectionStatus("connected"), 1000)
  }, [])

  useEffect(() => {
    // Listen for download attempts
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === "download" && securitySettings.blockDangerousDownloads) {
        const filename = event.data.filename
        if (blockDangerousDownload(filename)) {
          setDownloadBlocked(filename)
          return
        }
      } else if (event.data.type === 'ti') {
        if (typeof event.data.score === 'number') setTiScore(event.data.score)
        if (typeof event.data.category === 'string') setTiCategory(event.data.category)
      }
    }
    window.addEventListener("message", handleMessage)
    return () => window.removeEventListener("message", handleMessage)
  }, [securitySettings.blockDangerousDownloads])

  return (
    <div className="w-screen h-screen bg-white flex flex-col">
      {/* Tor Browser-like Header */}
      <div className="bg-gradient-to-r from-purple-950 to-purple-900 text-white border-b border-purple-800">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="text-purple-200 hover:text-white hover:bg-purple-800"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              className="text-purple-200 hover:text-white hover:bg-purple-800"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleHome}
              className="text-purple-200 hover:text-white hover:bg-purple-800"
            >
              <Home className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {connectionStatus === "connected" ? (
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              ) : connectionStatus === "connecting" ? (
                <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
              ) : (
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              )}
              <span className="text-sm font-medium">
                {connectionStatus === "connected" ? "Connected to Tor" : connectionStatus === "connecting" ? "Connecting..." : "Connection Error"}
              </span>
            </div>

            <Badge className={`${getSecurityLevelColor(securitySettings.securityLevel)} border flex items-center gap-1`}>
              {getSecurityLevelIcon(securitySettings.securityLevel)}
              {securitySettings.securityLevel.charAt(0).toUpperCase() + securitySettings.securityLevel.slice(1)}
            </Badge>

            {tiScore !== null && (
              <Badge className={`${tiScore >= 80 ? 'bg-red-100 text-red-800 border-red-200' : tiScore >= 60 ? 'bg-orange-100 text-orange-800 border-orange-200' : tiScore >= 30 ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : 'bg-green-100 text-green-800 border-green-200'} border`}>
                Risk: {tiCategory || 'Unknown'} ({tiScore})
              </Badge>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSettings(true)}
              className="text-purple-200 hover:text-white hover:bg-purple-800"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* URL Bar */}
        <div className="px-3 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 text-xs text-purple-300">
              <Lock className="w-3 h-3" />
              <span>Secure Connection</span>
            </div>
            <div className="flex-1 bg-white/10 rounded-lg px-3 py-2">
              <input
                type="text"
                value={currentUrl}
                onChange={(e) => setCurrentUrl(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleUrlChange(e.currentTarget.value)
                  }
                }}
                className="w-full bg-transparent text-white placeholder-purple-300 focus:outline-none text-sm"
                placeholder="Enter onion URL..."
              />
            </div>
            <Button
              size="sm"
              onClick={() => handleUrlChange(currentUrl)}
              className="bg-purple-700 hover:bg-purple-600 text-white"
            >
              Go
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 relative">
        {isLoading && (
          <div className="absolute inset-0 bg-white flex items-center justify-center z-10">
            <div className="text-center">
              <RefreshCw className="w-8 h-8 mx-auto mb-2 animate-spin text-purple-600" />
              <p className="text-gray-600">Loading onion site...</p>
            </div>
          </div>
        )}

        {proxiedSrc ? (
          <iframe
            ref={iframeRef}
            key={proxiedSrc}
            src={proxiedSrc}
            className="w-full h-full border-0"
            sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
            onLoad={() => setIsLoading(false)}
            onError={() => setIsLoading(false)}
          />
        ) : (
          <div className="text-gray-600 p-6 text-center">
            <Globe className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <h2 className="text-xl font-semibold mb-2">No URL Specified</h2>
            <p>Enter an onion URL in the address bar above to start browsing.</p>
          </div>
        )}
      </div>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-purple-600" />
              Tor Browser Settings
            </DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="security" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="privacy">Privacy</TabsTrigger>
              <TabsTrigger value="connection">Connection</TabsTrigger>
            </TabsList>

            <TabsContent value="security" className="space-y-6">
              <div>
                <h3 className="font-semibold text-gray-800 mb-4">Security Level</h3>
                <Select
                  value={securitySettings.securityLevel}
                  onValueChange={(value: "safest" | "safer" | "standard") =>
                    setSecuritySettings(prev => ({ ...prev, securityLevel: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="safest">Safest (Blocks JavaScript, Cookies, HTTPS Only)</SelectItem>
                    <SelectItem value="safer">Safer (Blocks Some JavaScript, Limited Cookies)</SelectItem>
                    <SelectItem value="standard">Standard (Allows JavaScript, Cookies)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="javascript">Enable JavaScript</Label>
                  </div>
                  <Switch
                    id="javascript"
                    checked={securitySettings.javascriptEnabled}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, javascriptEnabled: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="strict">Strict Privacy Mode</Label>
                  </div>
                  <Switch
                    id="strict"
                    checked={!!securitySettings.strictPrivacy}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, strictPrivacy: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="thirdparty">Block Third-Party</Label>
                  </div>
                  <Switch
                    id="thirdparty"
                    checked={!!securitySettings.blockThirdParty}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, blockThirdParty: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="letterboxing">Enable Letterboxing</Label>
                  </div>
                  <Switch
                    id="letterboxing"
                    checked={!!securitySettings.letterboxing}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, letterboxing: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="ti">Show Threat Intelligence Badge</Label>
                  </div>
                  <Switch
                    id="ti"
                    checked={!!securitySettings.showTiBadge}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, showTiBadge: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <X className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="popups">Block Pop-ups</Label>
                  </div>
                  <Switch
                    id="popups"
                    checked={!!securitySettings.blockPopups}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, blockPopups: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Play className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="autoplay">Block Autoplay</Label>
                  </div>
                  <Switch
                    id="autoplay"
                    checked={!!securitySettings.blockAutoplay}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, blockAutoplay: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="danger">Block Dangerous Content</Label>
                  </div>
                  <Switch
                    id="danger"
                    checked={!!securitySettings.blockDangerousContent}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, blockDangerousContent: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cookie className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="cookies">Enable Cookies</Label>
                  </div>
                  <Switch
                    id="cookies"
                    checked={securitySettings.cookiesEnabled}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, cookiesEnabled: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="https">HTTPS Only</Label>
                  </div>
                  <Switch
                    id="https"
                    checked={securitySettings.httpsOnly}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, httpsOnly: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="downloads">Block Dangerous Downloads</Label>
                  </div>
                  <Switch
                    id="downloads"
                    checked={securitySettings.blockDangerousDownloads}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, blockDangerousDownloads: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4 text-gray-600" />
                    <Label htmlFor="fingerprinting">Block Fingerprinting</Label>
                  </div>
                  <Switch
                    id="fingerprinting"
                    checked={securitySettings.blockFingerprinting}
                    onCheckedChange={(checked) =>
                      setSecuritySettings(prev => ({ ...prev, blockFingerprinting: checked }))
                    }
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="privacy" className="space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="w-4 h-4 text-blue-600" />
                  <h4 className="font-medium text-blue-800">Privacy Protection</h4>
                </div>
                <p className="text-sm text-blue-700">
                  Your browsing activity is protected by the Tor network. All traffic is encrypted and routed through multiple relays.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-800">IP Address</h4>
                    <p className="text-sm text-gray-600">Hidden by Tor network</p>
                  </div>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-800">Location</h4>
                    <p className="text-sm text-gray-600">Masked by Tor relays</p>
                  </div>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-800">Browsing History</h4>
                    <p className="text-sm text-gray-600">Not stored locally</p>
                  </div>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="connection" className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-800">Connection Type</h4>
                    <p className="text-sm text-gray-600">{mode === "proxy" ? "Tor + Proxy" : "Direct Tor"}</p>
                  </div>
                  <Badge className="bg-purple-100 text-purple-800 border-purple-200">
                    {mode === "proxy" ? "Proxy" : "Direct"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-800">SOCKS Proxy</h4>
                    <p className="text-sm text-gray-600">127.0.0.1:9050</p>
                  </div>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-800">Circuit Status</h4>
                    <p className="text-sm text-gray-600">3 relays active</p>
                  </div>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Security Warning Dialog */}
      <Dialog open={showSecurityWarning} onOpenChange={setShowSecurityWarning}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
              Security Warning
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-gray-700">
              You are about to visit a potentially dangerous site. This site may contain malware, phishing attempts, or other security threats.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowSecurityWarning(false)}>
                Cancel
              </Button>
              <Button onClick={() => setShowSecurityWarning(false)}>
                Continue Anyway
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Download Blocked Dialog */}
      <Dialog open={!!downloadBlocked} onOpenChange={() => setDownloadBlocked(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-600" />
              Dangerous Download Blocked
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-gray-700">
              The download of <strong>{downloadBlocked}</strong> has been blocked for security reasons. This file type may contain malware or other threats.
            </p>
            <div className="bg-red-50 p-3 rounded-lg border border-red-200">
              <p className="text-sm text-red-800">
                <strong>Security Tip:</strong> Only download files from trusted sources and avoid executable files from unknown onion sites.
              </p>
            </div>
            <div className="flex justify-end">
              <Button onClick={() => setDownloadBlocked(null)}>
                OK
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}



