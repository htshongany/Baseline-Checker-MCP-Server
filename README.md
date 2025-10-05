# Baseline Checker MCP Server

A Model Context Protocol (MCP) server that analyzes web code to verify if the features used are [Web Baseline](https://web.dev/baseline/) compatible - meaning they're widely available across all modern browsers.

## Features

- 🔍 **Feature Detection**: Automatically detects web features used in HTML, CSS, and JavaScript code
- ✅ **Baseline Verification**: Checks if detected features are Baseline (widely available)
- 📊 **Detailed Reports**: Provides comprehensive analysis with severity levels
- 🔄 **Alternative Suggestions**: Recommends Baseline alternatives for non-compatible features
- 🏗️ **Modular Architecture**: Clean separation of concerns for maintainability

## Installation

1. Clone this repository:
```bash
git clone <repository-url>
cd baseline-checker-mcp
```

2. Install dependencies:
```bash
npm install
```

3. Build the project:
```bash
npm run build
```

## Configuration

### For Claude Desktop

Add the following to your Claude Desktop configuration file:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "baseline-checker": {
      "command": "node",
      "args": ["/absolute/path/to/your/project/dist/index.js"]
    }
  }
}
```

### For Other MCP Clients

Use the built server at `dist/index.js` with Node.js as the runtime.

## Usage

Once configured, you can use the following tools through your MCP client:

### `check_baseline`

Analyzes code for Baseline compatibility:

```
Please check if this code uses Baseline features:
```

### `suggest_baseline_alternatives`

Gets alternatives for specific features:

```
Suggest Baseline alternatives for "container-queries"
```

## Architecture

The project follows a modular architecture with clear separation of responsibilities:

```
src/
├── types/           # Type definitions
├── detectors/       # Feature detection logic
├── analyzers/       # Baseline analysis logic
├── reporters/       # Report generation
├── services/        # Business logic services
├── tools/           # MCP tool definitions and handlers
└── index.ts         # Main server entry point
```

### Key Components

- **Feature Detector**: Identifies web features in code using regex patterns
- **Baseline Analyzer**: Evaluates compatibility status of detected features
- **Report Generator**: Creates detailed markdown reports
- **Alternatives Service**: Suggests Baseline-compatible alternatives
- **Tool Handlers**: Process MCP tool requests

## Supported Features

The server can detect and analyze various web features including:

- CSS Grid and Flexbox
- Modern JavaScript (async/await, arrow functions, modules)
- Web APIs (Fetch, Intersection Observer, Service Workers)
- CSS features (Custom Properties, Container Queries)
- And many more...

## Development

### Scripts

- `npm run build` - Build the TypeScript project
- `npm run dev` - Watch mode for development
- `npm start` - Run the built server

### Adding New Features

1. Add detection patterns in `src/detectors/feature-detector.ts`
2. The analyzer will automatically process new patterns
3. Update tests and documentation as needed

## Report Format

The server generates detailed reports with:

- **Summary**: Overall compatibility status
- **Critical Issues**: Discouraged features that should be avoided
- **Limited Compatibility**: Non-Baseline features with limited browser support
- **Newly Available**: Recently Baseline features that may need consideration

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with proper TypeScript types
4. Add tests for new functionality
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Related Projects

- [Web Features](https://github.com/web-platform-dx/web-features) - The underlying data source
- [Model Context Protocol](https://modelcontextprotocol.io/) - The protocol specification
- [Web Baseline](https://web.dev/baseline/) - Learn more about Web Baseline