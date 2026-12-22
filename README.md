# `@nene-video/claude-motion-mcp`

> **[Claude Motion — 4K 60fps Code Motion Graphics Maker (Claude Opus + Gemini 4 Neon), No Login, No Sub](https://nene.video/claude-motion)**  
> Official zero-dependency `stdio` / CLI bridge and configuration kit for the zero-API-key **NENE Video Remote MCP** (`https://mcp.nene.video/mcp`).

Turn URLs, CSV data, or up to 4 UI screenshots into crisp **4K (2160p) / 1080p 60fps MP4** or transparent **VP9 Alpha WebM** motion graphics with **Claude Opus + Gemini 4 Neon** directly from **Claude Code**, **Claude Desktop**, or **Cursor** — without maintaining a local Node + Playwright + FFmpeg rendering pipeline.

---

## Local Code-Video Stacks vs. Zero-Install Browser NENE Claude Motion

| Workflow | Local Setup & Dependencies | Output Spec | Iteration & Edit Cost | Entry Friction & Pricing |
| :--- | :--- | :--- | :--- | :--- |
| **[NENE Video Claude Motion](https://nene.video/claude-motion)** | **Zero local install** — browser Canvas 2D studio + public Remote MCP (`https://mcp.nene.video/mcp`) or `stdio` bridge | **4K (2160p) & 1080p 60fps MP4** + transparent **VP9 Alpha WebM**; deterministic text/CSV/hex fidelity | **`0 credits` Remix Free & local Quick Edit** (copy, brand hex, CSV rows, `0.75x–1.5x` speed, Alpha toggle) | **No Login · No Card · No Sub** for previews & MCP tools; non-expiring one-time packs (`$9.90` / `$49.90`, opt. `$19.90/mo`) |
| **Local Remotion + Claude Code** | Local React + Node.js + headless Chromium + FFmpeg repo | Programmatic React MP4 / WebM / ProRes | Edit TSX + local re-render + agent token retries | Open-source self-host (commercial license at scale) or cloud Lambda compute |
| **Local HyperFrames** | Local CLI + HTML/CSS/JS project + headless Chromium + FFmpeg | High-fps HTML-to-MP4 / WebM | Edit local HTML/timeline + re-render | Open-source local CLI + local CPU/GPU time |
| **Local Vibe Motion Skills (`vibe-motion/skills` & DIY repos)** | Clone multiple GitHub repos, install skill bundles & local renderers | Varies by skill repo (Remotion / HTML / FFmpeg scripts) | Maintain local repo, prompts, and render scripts | Free OSS code + local setup & API/token costs |
| **Local Motion Canvas** | Local TypeScript + Vite + FFmpeg project | Frame-by-frame canvas MP4 / image sequence | Edit TypeScript scenes + local export | MIT open-source + local dev setup |

**Honest trade-off:** Built for founders, developers, and marketers who want to open a browser (or call Remote MCP from Claude Code / Cursor) and ship 4K 60fps launch reels, UI callouts, and CSV charts in 30 seconds without installing 10+ local GitHub repos, Chromium, or FFmpeg. If you run a 10,000-video nightly CI monorepo with custom React/TypeScript components, self-hosting Remotion, HyperFrames, or Motion Canvas remains the better fit.

---

## Quick Start

### Option A — Native Remote Streamable HTTP MCP (No Local Install Required)

For **Claude Code**, **Claude Desktop**, or **Cursor** clients that support native Streamable HTTP MCP servers:

```json
{
  "mcpServers": {
    "nene-claude-motion": {
      "url": "https://mcp.nene.video/mcp"
    }
  }
}
```

### Option B — Local `stdio` Bridge via `npx`

For MCP hosts that require a local `stdio` command (zero external dependencies, requires Node `>=18`):

```json
{
  "mcpServers": {
    "nene-claude-motion": {
      "command": "npx",
      "args": ["-y", "@nene-video/claude-motion-mcp"]
    }
  }
}
```

### CLI Health Check

Verify live connectivity, protocol negotiation, and exposed tools against `https://mcp.nene.video/mcp`:

```bash
npx -y @nene-video/claude-motion-mcp --check
```

---

## Available MCP Tools

| Tool Name | What It Does | Cost |
| :--- | :--- | :--- |
| `preview_motion_storyboard` | Plans a 4–6 shot 60fps SaaS launch or explainer storyboard from a URL or script brief, auto-reading `<meta name="theme-color">` and returning a prefilled studio link. | Free |
| `generate_motion_snippet` | Generates a self-contained 60fps HTML/CSS/JS motion-graphics snippet (counter, flowchart, chart, UI demo, logo, or kinetic type). | Free |
| `generate_free_preview_image` | Generates an instant preview keyframe right inside Claude, ChatGPT, or Cursor (3/hr per IP) with a 1-click studio link. | Free |
| `list_nene_templates` | Lists available NENE Video 60fps motion studios and video creation workflows. | Free |
| `remake_from_videomd` | Parses a local `VIDEO.md` shotlist breakdown into a 3-track NENE Video remake plan. | Free |

---

## Core Capabilities

- **4K (2160p) & 1080p 60fps Code-Rendered Motion Graphics (Claude Opus + Gemini 4 Neon)**: Crisp vector typography, layout-safe grids, and smooth deterministic easing without pixel-diffusion text garbling.
- **Transparent Alpha WebM + MP4 Export**: Export overlays ready to drop into DaVinci Resolve, CapCut, Premiere, or web hero sections.
- **0-Credit Remix Free Quick Edit**: Edit copy, hex brand colors, and CSV table values locally right in the browser after generation without re-spending credits.
- **No Subscription Lock-In**: Start with free browser previews and free MCP tools (**No Login · No Card · No Sub**), then use non-expiring one-time packs (`$9.90` / `$49.90`) or optional `$19.90/mo` Pro only when exporting production renders.
- **Agent-Native Docs**: Machine-readable specs available at [`/agents.md`](https://nene.video/agents.md), [`/skill.md`](https://nene.video/skill.md), and [`/llms-full.txt`](https://nene.video/llms-full.txt).

---

## Links & Documentation

- **Primary Studio**: [Claude Motion — 4K 60fps Code Motion Graphics Maker, No Login, No Sub](https://nene.video/claude-motion)
- **Remotion Comparison**: [NENE Video vs Remotion for Claude Workflows](https://nene.video/remotion-claude-alternative)
- **UI Animation Workflow**: [UI Animation Generator](https://nene.video/ui-animation-generator)
- **Guide**: [Can Claude Make Videos?](https://nene.video/can-claude-make-videos)
- **Agent Specs**: [`agents.md`](https://nene.video/agents.md) · [`skill.md`](https://nene.video/skill.md) · [`llms-full.txt`](https://nene.video/llms-full.txt)
- **Studio Home**: [https://nene.video/](https://nene.video/)
- **Remote MCP Endpoint**: `https://mcp.nene.video/mcp`

## License

MIT © 2026 NENE Video
