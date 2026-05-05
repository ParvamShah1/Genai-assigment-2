# AI Agent CLI Tool

A conversational CLI agent that runs in the terminal. Give it natural language instructions and it will reason through the task, take actions step-by-step, and produce real output files.

Built as an assignment to clone the **Scaler Academy** website using an AI agent loop.

## Features

- **Interactive CLI** — chat with the agent directly in your terminal
- **Agent Loop** — follows a START → THINK → TOOL → OBSERVE → OUTPUT reasoning cycle
- **Multi-step execution** — breaks down tasks into smaller steps instead of doing everything at once
- **File generation** — creates HTML, CSS, and JS files
- **Browser preview** — automatically opens the generated website in your browser

## Setup

1. **Clone the repo**

```bash
git clone https://github.com/YOUR_USERNAME/ai-agent-cli.git
cd ai-agent-cli
```

2. **Install dependencies**

```bash
npm install
```

3. **Add your Anthropic API key**

Create a `.env` file:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

4. **Run the agent**

```bash
npm start
```

## Usage

After starting, type your instruction. For example:

```
🧑 You: Clone the Scaler Academy website with header, hero section, and footer. Save it in ./output folder and open it in my browser.
```

The agent will:
1. Plan the approach
2. Create the HTML structure
3. Add CSS styling
4. Add JavaScript interactivity
5. Open the result in your browser

### Commands

| Command | Description |
|---------|-------------|
| `exit` / `quit` | Close the agent |
| `clear` | Reset the conversation |

## Architecture

```
User Input → LLM (gpt-4.1-mini) → JSON Step
                                      ↓
                              START / THINK → loop back
                              TOOL → execute → OBSERVE → loop back
                              OUTPUT → display & stop
```

### Available Tools

| Tool | Description |
|------|-------------|
| `writeFile` | Write content to a file (creates dirs if needed) |
| `readFile` | Read a file's content |
| `executeCommand` | Run a shell command |
| `openInBrowser` | Open an HTML file in the default browser |

## Tech Stack

- Node.js (ES Modules)
- Anthropic Claude API (claude-sonnet-4-20250514)
- chalk — terminal colors
- ora — loading spinners

## Demo

[YouTube Demo Video](YOUR_YOUTUBE_LINK_HERE)
