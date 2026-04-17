<p align="center">
  <img src="assets/banner.png" alt="Question Why Banner" width="100%" />
</p>

<h1 align="center">❓ Question Why</h1>

<p align="center">
  <strong>A structured thinking system where every reply must be a question.</strong><br/>
  <em>Deep conversations, not quick reactions.</em>
</p>

<p align="center">
  <a href="#-features"><img src="https://img.shields.io/badge/Features-12+-7c5cfc?style=for-the-badge&logoColor=white" alt="Features" /></a>
  <a href="#-quick-start"><img src="https://img.shields.io/badge/Quick_Start-1_min-34d399?style=for-the-badge" alt="Quick Start" /></a>
  <a href="#-philosophy"><img src="https://img.shields.io/badge/Philosophy-Slow_Thinking-fbbf24?style=for-the-badge" alt="Philosophy" /></a>
  <a href="#-license"><img src="https://img.shields.io/badge/License-MIT-e8eaf0?style=for-the-badge" alt="License" /></a>
</p>

<p align="center">
  <a href="#-demo">View Demo</a> •
  <a href="#-features">Features</a> •
  <a href="#%EF%B8%8F-architecture">Architecture</a> •
  <a href="#-contributing">Contributing</a>
</p>

---

## 🧠 Philosophy

> **"The quality of your answers is determined by the quality of your questions."**

Modern social platforms optimize for engagement — fast reactions, hot takes, infinite scroll. **Question Why** inverts this paradigm entirely:

| Traditional Platforms | Question Why |
|---|---|
| 💬 Replies can be anything | ❓ Every reply **must** be a question |
| ⚡ Instant gratification | ⏳ 20-second **mandatory thinking timer** |
| 🔄 Infinite scrolling feeds | 🌳 **Tree-structured** branching conversations |
| 📊 Engagement metrics | 🎯 **Reflection scores** based on depth & quality |
| 🚀 Post as fast as possible | 🚦 **Rate limiting** — max 3 posts per minute |

The result? Conversations that go *deeper*, not just wider.

---

## 🖼️ Demo

<p align="center">
  <img src="assets/demo-screenshot.png" alt="Question Why — Tree View" width="90%" />
  <br/>
  <em>Tree-structured conversation view with depth indicators, reflection scores, and branching threads</em>
</p>

<details>
<summary>📝 <strong>Compose Modal — Guided Reflection</strong></summary>
<br/>
<p align="center">
  <img src="assets/compose-modal.png" alt="Compose Modal" width="70%" />
</p>

The compose modal enforces thoughtful writing through real-time validation:
- ✅ Must contain a genuine question (? required)
- ✅ Minimum 5-word threshold
- ✅ 20-second reflection timer with animated SVG ring
- ✅ Rate limiting indicator (3 submissions/minute)
- ✅ Live word count with color-coded feedback
</details>

---

## ✨ Features

### 🔒 Core Constraints — By Design

These aren't limitations — they're the *entire point*.

| Constraint | What It Does | Why It Matters |
|---|---|---|
| **❓ Mandatory Questions** | Every entry must contain a `?` with 5+ words | Forces genuine inquiry instead of statements |
| **⏳ Reflection Timer** | 20-second countdown before you can submit | Prevents impulse replies; encourages thinking |
| **🚦 Rate Limiting** | Max 3 submissions per 60-second window | Prevents flooding; increases signal-to-noise |
| **🌳 Tree Structure** | Replies branch into a visual tree, not a flat list | Reveals the *shape* of a conversation |
| **📏 Max Depth: 12** | Conversations can go 12 levels deep maximum | Encourages focused, progressive deepening |
| **🔇 Score Gating** | Entries scoring below 0.3 cannot receive replies | Low-effort posts are naturally pruned |

### 🎨 Interface & Experience

- **🌙 Premium Dark Theme** — Deep indigo palette with glassmorphism nav, custom scrollbars, and ambient purple accents
- **⚡ Smooth Animations** — Node entrance animations, spring-physics modal, toast notifications, and floating glyph on the welcome screen
- **🔍 Thread Search** — Instant filtering across all threads from the sidebar
- **📊 Live Statistics** — Thread count, total entries, and max depth displayed in the nav bar
- **📱 Responsive Layout** — Collapsible sidebar on mobile with swipe-friendly UI
- **💾 Persistent Storage** — All data saved to `localStorage`; your threads survive page refreshes

### 🛠️ Advanced Features

<table>
<tr>
<td width="50%">

**🗑️ Thread Deletion**
Delete entire threads (with confirmation dialog) from the root node action menu. No orphaned data.

**🔀 Sortable Sidebar**
Toggle between `Sort: Recent` and `Sort: Score` to organize threads by creation time or average reflection quality.

**📐 Descendant Counts**
Collapse buttons show *total descendants* (not just direct children), giving you a quick sense of subtree size.

</td>
<td width="50%">

**🥇 Best-Leaf Scoring**
Thread headers display the score of the highest-scoring *leaf node* — surfacing where the best thinking ended up.

**⌨️ Keyboard Shortcuts**
- <kbd>N</kbd> — Open new thread compose
- <kbd>Esc</kbd> — Close modal
- <kbd>Ctrl</kbd>+<kbd>Enter</kbd> — Submit entry

**🎨 Live Word Count Coloring**
Word count dynamically changes color: gray (empty) → red (below minimum) → amber (short) → green (good length).

</td>
</tr>
</table>

- **📜 Auto-scroll on Submit** — After submitting a reply, the view smoothly scrolls to your new entry
- **🔄 Per-Thread Collapse State** — Collapsed/expanded branches are remembered *per thread*, not globally
- **🌱 Seed Data** — First-time visitors see two pre-loaded demo threads to understand the system immediately

---

## 🚀 Quick Start

### Prerequisites

None. This is a **zero-dependency**, pure HTML/CSS/JS application. No build step, no Node.js, no frameworks.

### Run Locally

```bash
# Clone the repository
git clone https://github.com/zain31197/Question-Why.git
cd Question-Why

# Open in your browser — pick any method:
# Option 1: Direct file
open index.html          # macOS
start index.html         # Windows
xdg-open index.html      # Linux

# Option 2: Local server (if you have Python)
python -m http.server 8000
# → Visit http://localhost:8000

# Option 3: VS Code Live Server
# Install the "Live Server" extension → Right-click index.html → "Open with Live Server"
```

That's it. No `npm install`, no `.env` files, no Docker. Just open and think.

---

## 🏗️ Architecture

### File Structure

```
Question-Why/
├── index.html          # Semantic HTML5 structure (205 lines)
├── styles.css          # Complete design system (1,135 lines)
├── app.js              # Application logic & state management (861 lines)
├── assets/
│   ├── banner.png      # Repository banner
│   ├── demo-screenshot.png
│   └── compose-modal.png
└── README.md
```

### Design System

The CSS is built on a custom design token system using CSS Custom Properties:

```css
:root {
  /* Palette */
  --bg-deep:       #07080d;    /* Deepest background */
  --bg-surface:    #0e1019;    /* Sidebar / surfaces */
  --bg-card:       #14161f;    /* Card backgrounds */
  --accent:        #7c5cfc;    /* Primary purple */
  --accent-light:  #9b82ff;    /* Highlight purple */
  --green:         #34d399;    /* Success / high scores */
  --red:           #f87171;    /* Error / low scores */
  --amber:         #fbbf24;    /* Warning / mid scores */
  
  /* Typography */
  --font-sans: 'Inter', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
  
  /* Motion */
  --ease-out:    cubic-bezier(0.16, 1, 0.3, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

### Application State

```
┌──────────────────────────────────────────┐
│  State (in-memory)                       │
├──────────────────────────────────────────┤
│  threads[]        → All thread objects   │
│  activeThread     → Currently viewed ID  │
│  replyTarget      → Entry being replied  │
│  submissions[]    → Rate limit tracker   │
│  collapsed<Map>   → Per-thread collapse  │
│  sidebarSort      → 'recent' | 'score'  │
├──────────────────────────────────────────┤
│  Persistence: localStorage('qw_threads') │
└──────────────────────────────────────────┘
```

### Data Model

```
Thread {
  id: UUID
  title: string (truncated from root entry)
  createdAt: Date
  entries: Entry[]
}

Entry {
  id: UUID
  parentId: UUID | null      ← null = root entry
  content: string
  score: float [0–1]         ← computed reflection score
  containsQuestion: boolean
  wordCount: number
  createdAt: Date
}
```

### Scoring Algorithm

The **reflection score** (0.0 – 1.0) is computed from two signals:

```
score = (normalizedWordCount × 0.6) + (questionPresence × 0.4)

where:
  normalizedWordCount = min(wordCount / 50, 1.0)
  questionPresence    = containsQuestion ? 1.0 : 0.0
```

| Score Range | Badge Color | Meaning |
|---|---|---|
| `≥ 0.60` | 🟢 Green | High reflection quality |
| `0.35 – 0.59` | 🟡 Amber | Moderate effort |
| `< 0.35` | 🔴 Red | Low quality — replies blocked |

---

## 🧩 How It Works

```mermaid
flowchart TD
    A[User clicks New Thread or Reply] --> B[Compose Modal Opens]
    B --> C[User starts typing]
    C --> D[20s Reflection Timer begins]
    C --> E[Real-time validation]
    E --> E1{Contains '?'}
    E --> E2{5+ words}
    E --> E3{Timer done}
    E --> E4{Rate limit ok}
    E1 & E2 & E3 & E4 -->|All pass| F[Submit enabled]
    F --> G[Compute reflection score]
    G --> H{New thread or reply?}
    H -->|New thread| I[Create thread + root entry]
    H -->|Reply| J[Add entry to tree]
    I & J --> K[Save to localStorage]
    K --> L[Re-render tree + sidebar]
    L --> M[Auto-scroll to new entry]
```

---

## 🎯 Use Cases

<table>
<tr>
<td>🧑‍🎓 <strong>Education</strong></td>
<td>Teach Socratic method. Students practice asking questions instead of jumping to answers.</td>
</tr>
<tr>
<td>🧑‍💼 <strong>Product Thinking</strong></td>
<td>Run "5 Whys" root-cause analysis sessions with built-in structure and scoring.</td>
</tr>
<tr>
<td>🧘 <strong>Personal Reflection</strong></td>
<td>Journal by asking yourself progressively deeper questions about a topic.</td>
</tr>
<tr>
<td>👥 <strong>Team Retrospectives</strong></td>
<td>Force teams to ask "why did this happen?" instead of jumping to blame or fixes.</td>
</tr>
<tr>
<td>📚 <strong>Research</strong></td>
<td>Map out open questions in a research domain as branching trees of inquiry.</td>
</tr>
</table>

---

## 🛣️ Roadmap

- [ ] **Multi-user support** — WebSocket-based real-time collaboration
- [ ] **Backend persistence** — PostgreSQL with `ltree` extension for tree storage
- [ ] **AI question quality scoring** — LLM-based evaluation of question depth
- [ ] **Export to Markdown** — Full thread export with tree formatting
- [ ] **Dark/Light theme toggle** — System preference detection
- [ ] **Thread sharing** — Shareable URLs with embedded thread state
- [ ] **Tagging system** — Categorize threads by domain or topic
- [ ] **Analytics dashboard** — Track your questioning patterns over time

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'feat: add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Development Guidelines

- **Zero dependencies** — No npm packages. Keep it pure HTML/CSS/JS.
- **Design tokens** — All colors, fonts, and spacing must use CSS Custom Properties from `:root`.
- **Accessibility** — Use semantic HTML, ARIA labels, and keyboard navigation.
- **Naming** — BEM-inspired class names. Descriptive IDs for interactive elements.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **Design Inspiration** — Linear, Notion, and Arc Browser
- **Typography** — [Inter](https://rsms.me/inter/) & [JetBrains Mono](https://www.jetbrains.com/lp/mono/)
- **Philosophy** — Inspired by the Socratic method, *The 5 Whys*, and the slow thinking movement

---

<p align="center">
  <img src="https://img.shields.io/badge/Built_with-Pure_HTML%2FCSS%2FJS-7c5cfc?style=flat-square" alt="Built with" />
  <img src="https://img.shields.io/badge/Dependencies-Zero-34d399?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Bundle_Size-~60KB-fbbf24?style=flat-square" alt="Bundle Size" />
</p>

<p align="center">
  <strong>Stop answering. Start questioning.</strong><br/>
  <sub>Made with 🤔 by <a href="https://github.com/zain31197">zain31197</a></sub>
</p>
