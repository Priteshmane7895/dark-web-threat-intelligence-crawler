# Tor Browser Clone with Threat Intelligence

A privacy-focused web browser that routes all traffic through the Tor network, similar to the official Tor Browser, with integrated threat intelligence analysis.

## Features

### Core Privacy & Security
- **100% Tor Routing**: All traffic passes through Tor network via SOCKS5 proxy
- **No IP Leaks**: Comprehensive protection against IP address leakage
- **Fingerprinting Resistance**: Advanced anti-fingerprinting measures
- **Header Normalization**: Strips privacy-sensitive headers
- **Canvas/WebGL Protection**: Prevents canvas and WebGL fingerprinting
- **Audio Fingerprinting Protection**: Normalizes audio context fingerprinting
- **Font Enumeration Blocking**: Prevents font-based fingerprinting
- **Screen Resolution Normalization**: Fixed window size to prevent tracking
- **Timezone Spoofing**: Normalizes timezone information
- **High-Risk API Blocking**: Disables WebRTC, WebSockets, Service Workers, etc.

### Threat Intelligence
- **Real-time Analysis**: Analyzes URLs and content for threat indicators
- **Risk Scoring**: 0-100 risk score with Critical/High/Medium/Safe categories
- **Content Analysis**: Scans for malicious keywords, crypto addresses, commerce cues
- **Visual Indicators**: Clear threat level badges in the UI
- **Search Integration**: Threat analysis for search results

### Tor Browser-like Features
- **Security Settings**: Configurable privacy and security options
- **Strict Privacy Mode**: Enhanced privacy protections
- **Third-party Blocking**: Blocks third-party requests
- **Letterboxing**: Fixed window size for consistent fingerprinting
- **Popup Blocking**: Prevents unwanted popups
- **Autoplay Blocking**: Blocks media autoplay
- **Dangerous Content Blocking**: Blocks potentially harmful content
- **HTTPS Enforcement**: Forces HTTPS where possible (except .onion)

## Quick Start

### Prerequisites
- Linux (Ubuntu/Debian recommended)
- Node.js 18+ 
- Tor service
- pnpm package manager

### Installation

1. **Download and extract the project**
   ```bash
   unzip tor-browser-clone.zip
   cd tor-browser-clone
   ```

2. **Run the setup script**
   ```bash
   chmod +x setup-linux.sh
   ./setup-linux.sh
   ```

3. **Start the application**
   ```bash
   pnpm start
   ```

4. **Access the application**
   Open your browser and go to `http://localhost:3000`

### Manual Installation

If you prefer manual setup:

1. **Install dependencies**
   ```bash
   # Install Node.js (if not installed)
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Install Tor
   sudo apt-get update
   sudo apt-get install -y tor

   # Install pnpm
   npm install -g pnpm

   # Install project dependencies
   pnpm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your settings
   ```

3. **Start Tor service**
   ```bash
   sudo systemctl start tor
   sudo systemctl enable tor
   ```

4. **Build and run**
   ```bash
   pnpm build
   pnpm start
   ```

## Configuration

### Environment Variables

Create a `.env.local` file with the following variables:

```env
# Tor Configuration
TOR_SOCKS_URL=socks5h://127.0.0.1:9050
FORCE_TOR_ONLY=true
ONION_ONLY=true

# Timeout Configuration
TOR_TIMEOUT_MS=300000
TOR_RETRIES=2

# Security Settings
NODE_ENV=production
```

### Security Settings

The application includes several configurable security settings:

- **Strict Privacy**: Enhanced privacy protections
- **Block Third-party**: Blocks third-party requests
- **Letterboxing**: Fixed window size
- **Show TI Badge**: Display threat intelligence information
- **Block Popups**: Prevent popup windows
- **Block Autoplay**: Block media autoplay
- **Block Dangerous Content**: Block potentially harmful content
- **JavaScript**: Enable/disable JavaScript
- **Cookies**: Enable/disable cookies
- **HTTPS Only**: Force HTTPS connections

## Usage

### Basic Navigation
1. **Connect to Tor**: Click "Connect to Tor" to establish connection
2. **Search .onion sites**: Use the search bar to find .onion websites
3. **Browse securely**: All traffic is automatically routed through Tor
4. **View threat intelligence**: Check the threat level badge for security information

### Advanced Features
- **Security Settings**: Click the settings icon to configure privacy options
- **Threat Analysis**: View detailed threat intelligence for each site
- **Search Results**: Browse search results with threat level indicators
- **Direct Navigation**: Enter .onion URLs directly in the address bar

## Threat Intelligence

The threat intelligence system analyzes:

### Risk Categories
- **Critical**: Ransomware, 0-day exploits, botnets, illegal weapons
- **High**: Markets, fraud, malware, drugs, stolen data
- **Medium**: Forums, leaks, crypto mixers, social platforms
- **Safe**: News, blogs, legitimate information sites

### Analysis Features
- **URL Analysis**: Scans URLs for suspicious patterns
- **Content Analysis**: Analyzes page content for threat indicators
- **Commerce Detection**: Identifies marketplace and commercial activity
- **Crypto Address Detection**: Finds Bitcoin, Monero, Ethereum addresses
- **Contact Channel Detection**: Identifies off-platform communication channels

## Reporting (PDF/DOCX)

The app can generate two types of reports:

- Single-Site Case File: Use the "Make Report" button on a result row
- Professional Aggregated Report: Use the "Professional Report" tab and Generate button

Output formats:
- HTML (in-browser preview and download)
- PDF and DOCX (server-generated via Python)

Requirements installed by setup script:
- Python 3, venv, pip
- Python packages: reportlab, python-docx, matplotlib (see requirements.txt)

Environment variable (optional):
- PYTHON_BIN to override python3 path

## Security Considerations

### What This Application Does
- Routes ALL traffic through Tor network
- Provides comprehensive fingerprinting resistance
- Analyzes content for threat indicators
- Offers Tor Browser-like security features

### What This Application Does NOT Do
- Replace the official Tor Browser for maximum security
- Provide the same level of security as the official Tor Browser
- Guarantee complete anonymity (use official Tor Browser for critical operations)
- Provide the same level of code auditing as the official Tor Browser

### Important Notes
- This is a demonstration project with educational purposes
- For maximum security, use the official Tor Browser
- Always verify Tor connection before browsing
- Be cautious with sensitive information
- Keep the application updated

## Development

### Project Structure
```
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   │   ├── proxy/         # Main proxy endpoint
│   │   ├── search/        # Search API
│   │   └── tor/           # Tor status API
│   ├── onion/             # .onion viewer page
│   └── page.tsx           # Main page
├── components/            # React components
│   ├── ui/               # UI components
│   └── tor-browser-interface.tsx
├── lib/                   # Utility libraries
│   ├── threat-intel.ts   # Threat intelligence
│   └── utils.ts          # General utilities
├── public/               # Static assets
└── test/                 # Test files
```

### Running Tests
```bash
pnpm test
```

### Development Mode
```bash
pnpm dev
```

### Building for Production
```bash
pnpm build
pnpm start
```

## Troubleshooting

### Common Issues

1. **Tor Connection Failed**
   - Ensure Tor service is running: `sudo systemctl status tor`
   - Check Tor configuration: `sudo nano /etc/tor/torrc`
   - Restart Tor: `sudo systemctl restart tor`

2. **502 Timeout Errors**
   - .onion sites can be slow to load
   - Increase timeout in `.env.local`: `TOR_TIMEOUT_MS=600000`
   - Check if the .onion site is accessible

3. **Build Errors**
   - Clear node_modules: `rm -rf node_modules && pnpm install`
   - Check Node.js version: `node --version` (should be 18+)
   - Clear Next.js cache: `rm -rf .next`

4. **Permission Errors**
   - Ensure you're not running as root
   - Check file permissions: `chmod +x setup-linux.sh`

### Getting Help

- Check the console for error messages
- Verify Tor is running and accessible
- Ensure all dependencies are installed
- Check the environment configuration

## License

This project is for educational and demonstration purposes. Please use responsibly and in accordance with local laws.

## Disclaimer

This software is provided "as is" without warranty. The authors are not responsible for any misuse or security issues. For maximum security and anonymity, use the official Tor Browser from the Tor Project.

## Contributing

This is a demonstration project. For security-critical applications, please use the official Tor Browser and contribute to the Tor Project instead.

---

**Remember**: This is a demonstration project. For maximum security, use the official Tor Browser from the Tor Project.
