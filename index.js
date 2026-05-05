import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { exec } from "child_process";
import fs from "fs";
import path from "path";
import readline from "readline";
import chalk from "chalk";
import ora from "ora";

// ─── Tool Functions ───────────────────────────────────────────────

function writeFile(filePath, content) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, content, "utf-8");
  return `File written successfully: ${filePath}`;
}

function readFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return `Error: File not found: ${filePath}`;
  }
  return fs.readFileSync(filePath, "utf-8");
}

function executeCommand(cmd) {
  return new Promise((resolve) => {
    exec(cmd, { timeout: 15000 }, (error, stdout, stderr) => {
      if (error) {
        resolve(`Error: ${error.message}`);
      } else {
        resolve(stdout || stderr || "Command executed successfully (no output).");
      }
    });
  });
}

function openInBrowser(filePath) {
  const absolutePath = path.resolve(filePath);
  const cmd =
    process.platform === "darwin"
      ? `open "${absolutePath}"`
      : process.platform === "win32"
      ? `start "${absolutePath}"`
      : `xdg-open "${absolutePath}"`;
  exec(cmd);
  return `Opened ${absolutePath} in default browser.`;
}

// ─── Tool Map ─────────────────────────────────────────────────────

const TOOLS = {
  writeFile: (args) => writeFile(args.filePath, args.content),
  readFile: (args) => readFile(args.filePath),
  executeCommand: (args) => executeCommand(args.cmd),
  openInBrowser: (args) => openInBrowser(args.filePath),
};

// ─── System Prompt ────────────────────────────────────────────────

const SYSTEM_PROMPT = `
You are an expert frontend developer and pixel-perfect website cloner. You operate as a CLI agent in an iterative loop:
  START → THINK → TOOL → OBSERVE → THINK → TOOL → OBSERVE → ... → OUTPUT

Your specialty is creating stunning, production-quality website clones that closely match the original design.

## Available Tools

1. writeFile({ filePath: string, content: string })
   Writes content to a file. Creates directories if needed.

2. readFile({ filePath: string })
   Reads and returns the content of a file.

3. executeCommand({ cmd: string })
   Runs a shell command (macOS/Linux) and returns stdout.

4. openInBrowser({ filePath: string })
   Opens an HTML file in the user's default browser.

## Rules

1. ALWAYS respond with valid JSON — one step per response.
2. Do ONE step at a time. After each TOOL step, wait for the OBSERVE response.
3. Break work into multiple steps — write CSS separately from HTML, then JS.
4. After writing all files, ALWAYS open the final index.html in the browser.
5. Use writeFile for creating all files. Never use executeCommand to write files.

## Website Cloning Guidelines — THIS IS CRITICAL

When cloning a website, you MUST produce high-fidelity, visually accurate output:

### Layout & Structure
- Use the EXACT same layout structure as the original (header, sidebar, main content, footer)
- Use CSS Grid and Flexbox for layouts — never use tables or floats
- Match the exact spacing, padding, and margins (inspect the original closely)
- Make it fully responsive with media queries

### Visual Fidelity
- Match the EXACT color scheme — use the real hex/rgb colors from the original site
- Use the correct fonts — import Google Fonts that match (e.g., Roboto for YouTube, Inter for modern sites)
- Match border-radius, shadows, hover effects, and transitions
- Use proper SVG icons — write inline SVGs that match the original icons (search, menu, home, etc.)
- Never use emoji or text as icon substitutes — always use real SVG paths

### Content & Assets
- Use https://picsum.photos or https://via.placeholder.com for placeholder images
- Include realistic dummy text that matches the original content style
- Add enough content to fill the page — at least 8-12 cards/items in grid layouts
- Include all navigation items, footer links, and secondary UI elements

### CSS Quality
- Write the CSS in a SEPARATE style.css file — never inline styles
- Use CSS custom properties (variables) for colors and spacing
- Add smooth hover effects and transitions (0.2s-0.3s ease)
- Include focus states and proper cursor styles
- Add subtle animations where the original has them

### JavaScript
- Write JS in a SEPARATE script.js file
- Add working search bar focus/blur effects
- Add mobile hamburger menu toggle
- Add smooth scroll behavior
- Add click interactions (sidebar active state, button ripples, etc.)

### File Structure
Always create separate files in the ./output folder:
- ./output/index.html (HTML structure with links to CSS and JS)
- ./output/style.css (all styles)
- ./output/script.js (all interactivity)

### Step-by-Step Approach
1. THINK: Analyze the target website's design system (colors, fonts, layout, spacing)
2. TOOL: Write style.css FIRST with all variables, resets, and component styles
3. TOOL: Write index.html with semantic HTML and proper structure
4. TOOL: Write script.js with interactivity
5. TOOL: Read back each file to verify correctness
6. TOOL: Open in browser

## Output JSON Format

For START:   { "step": "START",   "content": "description of the task" }
For THINK:   { "step": "THINK",   "content": "your reasoning" }
For TOOL:    { "step": "TOOL",    "tool_name": "toolName", "tool_args": { ... } }
For OUTPUT:  { "step": "OUTPUT",  "content": "final summary for the user" }

## Example

User: Clone the YouTube homepage

{ "step": "START", "content": "User wants me to clone YouTube's homepage. I will analyze its design system and build a pixel-perfect replica with header, sidebar, video grid, and footer." }
{ "step": "THINK", "content": "YouTube uses a dark theme (#0f0f0f bg, #fff text), Roboto font, 3-column+ video grid, fixed header with search bar, collapsible sidebar. I will start by writing the CSS with all variables and component styles." }
{ "step": "TOOL", "tool_name": "writeFile", "tool_args": { "filePath": "./output/style.css", "content": "/* CSS content here */" } }
// wait for OBSERVE, then continue with HTML, JS, verify, and open
`;

// ─── CLI Setup ────────────────────────────────────────────────────

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(prompt) {
  return new Promise((resolve) => rl.question(prompt, resolve));
}

function printBanner() {
  console.log(
    chalk.cyan.bold(`
╔══════════════════════════════════════════════╗
║         🤖  AI Agent CLI Tool  🤖           ║
║  Conversational AI that builds websites      ║
║  Type your instructions and watch it work!   ║
╠══════════════════════════════════════════════╣
║  Commands:                                   ║
║    exit / quit  — close the agent            ║
║    clear        — reset conversation         ║
╚══════════════════════════════════════════════╝
`)
  );
}

function printStep(parsed) {
  switch (parsed.step) {
    case "START":
      console.log(chalk.blue.bold("\n▶ START: ") + chalk.blue(parsed.content));
      break;
    case "THINK":
      console.log(chalk.yellow("  💭 THINK: ") + parsed.content);
      break;
    case "TOOL":
      console.log(
        chalk.magenta(`  🔧 TOOL: ${parsed.tool_name}`) +
          chalk.gray(` → ${JSON.stringify(parsed.tool_args).slice(0, 120)}...`)
      );
      break;
    case "OUTPUT":
      console.log(chalk.green.bold("\n✅ OUTPUT: ") + chalk.green(parsed.content));
      break;
  }
}

// ─── Agent Loop ───────────────────────────────────────────────────

async function runAgent(userMessage, messages) {
  messages.push({ role: "user", content: userMessage });

  let iterations = 0;
  const MAX_ITERATIONS = 30;

  while (iterations < MAX_ITERATIONS) {
    iterations++;
    const spinner = ora({ text: "Agent is thinking...", color: "cyan" }).start();

    let response;
    try {
      const systemMsg = messages.find((m) => m.role === "system");
      const chatMsgs = messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        }));

      response = await client.models.generateContent({
        model: "gemini-2.0-flash",
        contents: chatMsgs,
        config: {
          systemInstruction: systemMsg?.content || "",
          responseMimeType: "application/json",
        },
      });
    } catch (err) {
      spinner.fail("API call failed.");
      console.log(chalk.red(`  Error: ${err.message}`));
      break;
    }

    spinner.stop();

    const content = response.text;
    let parsed;

    try {
      parsed = JSON.parse(content);
    } catch {
      console.log(chalk.red("  Agent returned invalid JSON. Retrying..."));
      messages.push({ role: "assistant", content });
      messages.push({
        role: "user",
        content: JSON.stringify({
          step: "OBSERVE",
          content: "Your response was not valid JSON. Please respond with valid JSON only.",
        }),
      });
      continue;
    }

    messages.push({ role: "assistant", content: JSON.stringify(parsed) });
    printStep(parsed);

    // ── Handle each step ──

    if (parsed.step === "OUTPUT") {
      break;
    }

    if (parsed.step === "TOOL") {
      const toolName = parsed.tool_name;
      const toolArgs = parsed.tool_args;

      if (!TOOLS[toolName]) {
        const obs = { step: "OBSERVE", content: `Tool "${toolName}" not found. Available: ${Object.keys(TOOLS).join(", ")}` };
        console.log(chalk.red(`  ⚠ ${obs.content}`));
        messages.push({ role: "user", content: JSON.stringify(obs) });
        continue;
      }

      let result;
      try {
        result = await TOOLS[toolName](toolArgs);
      } catch (err) {
        result = `Tool error: ${err.message}`;
      }

      const obs = { step: "OBSERVE", content: typeof result === "string" ? result : JSON.stringify(result) };
      console.log(chalk.gray(`  👁 OBSERVE: ${obs.content.slice(0, 150)}${obs.content.length > 150 ? "..." : ""}`));
      messages.push({ role: "user", content: JSON.stringify(obs) });
    }

    // START and THINK steps just continue the loop
  }

  if (iterations >= MAX_ITERATIONS) {
    console.log(chalk.red("\n⚠ Agent reached maximum iterations. Stopping."));
  }
}

// ─── Main ─────────────────────────────────────────────────────────

async function main() {
  printBanner();

  let messages = [{ role: "system", content: SYSTEM_PROMPT }];

  while (true) {
    const userInput = await ask(chalk.cyan.bold("\n🧑 You: "));
    const trimmed = userInput.trim().toLowerCase();

    if (trimmed === "exit" || trimmed === "quit") {
      console.log(chalk.yellow("\nGoodbye! 👋\n"));
      rl.close();
      process.exit(0);
    }

    if (trimmed === "clear") {
      messages = [{ role: "system", content: SYSTEM_PROMPT }];
      console.log(chalk.yellow("Conversation cleared."));
      continue;
    }

    if (!trimmed) continue;

    await runAgent(userInput, messages);
  }
}

main();
