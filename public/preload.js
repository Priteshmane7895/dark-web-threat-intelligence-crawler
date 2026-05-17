(function () {
  try {
    // 1) User-Agent & headers are handled server-side; here we only spoof navigator
    var UA = 'Mozilla/5.0 (Windows NT 10.0; rv:102.0) Gecko/20100101 Firefox/102.0'
    var define = function (obj, prop, getter) {
      try { Object.defineProperty(obj, prop, { configurable: true, get: function () { return getter } }) } catch (e) {}
    }
    define(navigator, 'userAgent', UA)
    define(navigator, 'language', 'en-US')
    define(navigator, 'languages', ['en-US'])
    define(navigator, 'hardwareConcurrency', 2)
    define(navigator, 'deviceMemory', 2)
    define(navigator, 'plugins', [])

    // 2) Canvas, WebGL & Audio fingerprinting
    try {
      var constantPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
      var origToDataURL = HTMLCanvasElement.prototype.toDataURL
      HTMLCanvasElement.prototype.toDataURL = function () { return constantPng }
      var origGetImageData = CanvasRenderingContext2D.prototype.getImageData
      CanvasRenderingContext2D.prototype.getImageData = function () {
        return { data: new Uint8ClampedArray(4), width: 1, height: 1 }
      }
      if (window.WebGLRenderingContext) {
        var glGetParameter = WebGLRenderingContext.prototype.getParameter
        WebGLRenderingContext.prototype.getParameter = function (p) {
          if (p === 37445) return 'Mozilla'
          if (p === 37446) return 'WebGL'
          return glGetParameter.call(this, p)
        }
      }
      var origAudio = window.OfflineAudioContext || window.webkitOfflineAudioContext
      if (origAudio) {
        // Prevent audio hash by throwing on start
        var Fake = function () { throw new Error('AudioContext disabled') }
        window.OfflineAudioContext = Fake
        window.webkitOfflineAudioContext = Fake
      }
    } catch (e) {}

    // 3) Fonts & screen resolution
    try {
      // Letterboxing is handled with CSS by the host page. Limit client APIs here.
      define(screen, 'availHeight', 1000)
      define(screen, 'availWidth', 1000)
      define(screen, 'height', 1000)
      define(screen, 'width', 1000)
      // Disable font enumeration (common via Canvas already blocked)
      var origFonts = (navigator.fonts && navigator.fonts.check) ? navigator.fonts.check : null
      if (navigator.fonts) {
        navigator.fonts.check = function () { return false }
      }
      document.documentElement.style.fontFamily = 'sans-serif'
    } catch (e) {}

    // 4) Navigator & plugins already set above

    // 5) Time & clock skew
    try {
      var OrigDate = Date
      var FixedDate = function () { return new OrigDate(OrigDate.UTC.apply(OrigDate, arguments)) }
      FixedDate.prototype = OrigDate.prototype
      Date = FixedDate
      define(Intl.DateTimeFormat().resolvedOptions(), 'timeZone', 'UTC')
      var origTZ = Date.prototype.getTimezoneOffset
      Date.prototype.getTimezoneOffset = function () { return 0 }
    } catch (e) {}

    // 6) Disable high-risk APIs
    try {
      if (typeof RTCPeerConnection !== 'undefined') {
        var OldRTC = RTCPeerConnection
        window.RTCPeerConnection = function () { throw new Error('WebRTC disabled') }
      }
      if (window.WebSocket) {
        window.WebSocket = function () { throw new Error('WebSocket disabled') }
      }
      if (navigator.mediaDevices) {
        navigator.mediaDevices.getUserMedia = function () { return Promise.reject(new Error('Media devices disabled')) }
        navigator.mediaDevices.enumerateDevices = function () { return Promise.resolve([]) }
      }
      if (navigator.serviceWorker) {
        var sw = navigator.serviceWorker
        sw.register = async function () { throw new Error('ServiceWorker disabled') }
        sw.getRegistration = async function () { return undefined }
        sw.ready = Promise.reject(new Error('ServiceWorker disabled'))
      }
    } catch (e) {}
  } catch (e) {}
})();








