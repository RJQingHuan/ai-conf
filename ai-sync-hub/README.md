# AI Sync Hub

Cross-platform AI configuration synchronization tool for managing MCP servers, skills, and prompts across multiple IDEs and AI coding tools.

## Features

- **📋 Profile Management**: Create and manage multiple configuration profiles for different projects or workflows
- **🎯 Multi-Target Sync**: Sync configurations to VSCode, OpenAI Codex, Qoder, and custom tools
- **🔄 Cross-Platform**: Works on macOS, Windows, and Linux
- **🔌 MCP Server Support**: Configure STDIO, WebSocket, and SSE MCP servers
- **💡 Skills & Prompts**: Manage AI skills and prompt templates
- **📥 Import/Export**: Backup and share profiles easily

## Supported Tools

- Visual Studio Code (VSCode)
- OpenAI Codex
- Qoder
- Custom tools with configurable paths

## Installation

### Prerequisites

- Node.js 18+ 
- npm

### Build from Source

```bash
cd ai-sync-hub

# Install dependencies
npm install

# Run in development mode
npm start

# Build for production
npm run build        # Build for current platform
npm run build:mac    # Build for macOS
npm run build:win    # Build for Windows
npm run build:linux  # Build for Linux
```

## Usage

### 1. Create a Profile

1. Navigate to the **Profiles** tab
2. Click **New Profile**
3. Enter a profile name
4. Add MCP Servers, Skills, and Prompts as needed
5. Save the profile

### 2. Configure Targets

1. Navigate to the **Targets** tab
2. Click **Add Target**
3. Choose a tool type (VSCode, Codex, Qoder, or Custom)
4. For custom tools, specify the configuration file path
5. Save the target

### 3. Sync Configuration

1. Navigate to the **Sync** tab
2. Select a profile from the dropdown
3. Select a target (or use "Sync to All Targets")
4. Click **Execute Sync**

## Configuration Structure

### MCP Server Types

- **STDIO**: Command-line based servers
  ```json
  {
    "name": "filesystem",
    "type": "stdio",
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/dir"]
  }
  ```

- **WebSocket**: Real-time bidirectional communication
  ```json
  {
    "name": "my-server",
    "type": "websocket",
    "url": "ws://localhost:8080"
  }
  ```

- **SSE**: Server-Sent Events
  ```json
  {
    "name": "my-server",
    "type": "sse",
    "endpoint": "http://localhost:8080/sse"
  }
  ```

### Skills

Skills define AI capabilities with instructions:
```json
{
  "name": "Code Review Expert",
  "description": "Expert code reviewer for best practices",
  "instructions": "You are an expert code reviewer. Focus on..."
}
```

### Prompts

Reusable prompt templates:
```json
{
  "name": "Git Commit Message",
  "template": "Generate a conventional commit message for these changes..."
}
```

## Default Configuration Paths

### VSCode
- **Windows**: `%APPDATA%/Code/User/settings.json`
- **macOS**: `~/Library/Application Support/Code/User/settings.json`
- **Linux**: `~/.config/Code/User/settings.json`

### OpenAI Codex
- **Windows**: `%APPDATA%/OpenAI/Codex/config.json`
- **macOS**: `~/Library/Application Support/OpenAI/Codex/config.json`
- **Linux**: `~/.config/openai/codex/config.json`

### Qoder
- **Windows**: `%APPDATA%/Qoder/settings.json`
- **macOS**: `~/Library/Application Support/Qoder/settings.json`
- **Linux**: `~/.config/qoder/settings.json`

## Project Structure

```
ai-sync-hub/
├── src/
│   ├── main/          # Electron main process
│   │   └── main.js
│   ├── preload/       # Preload scripts
│   │   └── preload.js
│   └── renderer/      # Frontend UI
│       ├── index.html
│       ├── styles.css
│       └── renderer.js
├── package.json
└── README.md
```

## Security Notes

- The app uses Electron's context isolation for security
- No nodeIntegration in renderer process
- IPC bridge for secure communication between main and renderer

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.
