/* ══════════════════════════════════════════════════════════════
   QW — Question Why  ·  Application Logic
   ══════════════════════════════════════════════════════════════ */

; (function () {
  'use strict'

  // ═══════════════ CONSTANTS ═══════════════
  const REFLECTION_DELAY = 20          // seconds
  const RATE_LIMIT_MAX = 3           // max submissions
  const RATE_LIMIT_WINDOW = 60_000     // 60 seconds in ms
  const MIN_WORD_COUNT = 5
  const MAX_DEPTH = 12

  // ═══════════════ STATE ═══════════════
  let threads = []                // array of thread objects
  let activeThread = null              // currently viewed thread ID
  let replyTarget = null              // entry ID we're replying to (null = new thread)
  let timerInterval = null
  let timerStart = null
  let timerDone = false
  let submissions = []                // timestamps of recent submissions
  let collapsed = new Map()         // IMPROVEMENT 8: per-thread collapsed state (threadId → Set of entry IDs)
  let sidebarSort = 'recent'          // IMPROVEMENT 2: sidebar sort mode ('recent' or 'score')

  // ═══════════════ DOM REFS ═══════════════
  const $ = (id) => document.getElementById(id)

  const dom = {
    threadCount: $('thread-count'),
    entryCount: $('entry-count'),
    sidebarCount: $('sidebar-count'),
    threadList: $('thread-list'),
    sidebarEmpty: $('sidebar-empty'),
    welcomeScreen: $('welcome-screen'),
    threadView: $('thread-view'),
    threadTitle: $('thread-title'),
    threadDepth: $('thread-depth-badge'),
    threadEntries: $('thread-entries-badge'),
    threadScore: $('thread-score-badge'),
    treeContainer: $('tree-container'),
    modalOverlay: $('modal-overlay'),
    modalTitle: $('modal-title'),
    replyContext: $('reply-context'),
    replyPreview: $('reply-preview'),
    textarea: $('compose-textarea'),
    indQuestion: $('ind-question'),
    indWordcount: $('ind-wordcount'),
    indTimer: $('ind-timer'),
    indRatelimit: $('ind-ratelimit'),
    timerDisplay: $('timer-display'),
    rateDisplay: $('rate-display'),
    timerRingCtr: $('timer-ring-container'),
    timerRingProg: $('timer-ring-progress'),
    timerRingText: $('timer-ring-text'),
    wordCountDisp: $('word-count-display'),
    charCountDisp: $('char-count-display'),
    btnSubmit: $('btn-submit'),
    btnNewThread: $('btn-new-thread'),
    btnWelcome: $('btn-welcome-create'),
    modalClose: $('modal-close'),
    threadSearch: $('thread-search'),
    toastContainer: $('toast-container'),
    sortToggle: $('sort-toggle'),
  }

  // ═══════════════ UTILITIES ═══════════════

  function uuid() {
    return crypto.randomUUID ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0
        return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16)
      })
  }

  function wordCount(text) {
    return text.trim().split(/\s+/).filter(Boolean).length
  }

  function containsQuestion(text) {
    return text.includes('?')
  }

  function reflectionScore(text) {
    const wc = wordCount(text)
    const normalizedWc = Math.min(wc / 50, 1)       // 50 words = max word-score
    const questionVal = containsQuestion(text) ? 1 : 0
    return +(normalizedWc * 0.6 + questionVal * 0.4).toFixed(2)
  }

  function scoreClass(score) {
    if (score >= 0.6) return 'score-high'
    if (score >= 0.35) return 'score-mid'
    return 'score-low'
  }

  function timeAgo(date) {
    const s = Math.floor((Date.now() - date) / 1000)
    if (s < 60) return 'just now'
    if (s < 3600) return Math.floor(s / 60) + 'm ago'
    if (s < 86400) return Math.floor(s / 3600) + 'h ago'
    return Math.floor(s / 86400) + 'd ago'
  }

  function truncate(text, len = 80) {
    return text.length > len ? text.slice(0, len) + '…' : text
  }

  // ═══════════════ TOAST ═══════════════

  function toast(message, type = 'info') {
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' }
    const el = document.createElement('div')
    el.className = `toast toast-${type}`
    el.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span>${message}</span>`
    dom.toastContainer.appendChild(el)
    setTimeout(() => {
      el.classList.add('toast-exit')
      setTimeout(() => el.remove(), 260)
    }, 3500)
  }

  // ═══════════════ RATE LIMITING ═══════════════

  function pruneSubmissions() {
    const now = Date.now()
    submissions = submissions.filter(t => now - t < RATE_LIMIT_WINDOW)
  }

  function canSubmit() {
    pruneSubmissions()
    return submissions.length < RATE_LIMIT_MAX
  }

  function remainingSubmissions() {
    pruneSubmissions()
    return RATE_LIMIT_MAX - submissions.length
  }

  function recordSubmission() {
    submissions.push(Date.now())
  }

  // ═══════════════ COLLAPSED STATE HELPER (IMPROVEMENT 8) ═══════════════

  function getCollapsed() {
    if (!collapsed.has(activeThread)) collapsed.set(activeThread, new Set())
    return collapsed.get(activeThread)
  }

  // ═══════════════ THREAD HELPERS ═══════════════

  function getThread(id) {
    return threads.find(t => t.id === id)
  }

  function getEntry(thread, entryId) {
    return thread.entries.find(e => e.id === entryId)
  }

  function getEntryDepth(thread, entryId) {
    let depth = 0
    let current = getEntry(thread, entryId)
    while (current && current.parentId) {
      depth++
      current = getEntry(thread, current.parentId)
    }
    return depth
  }

  function getThreadMaxDepth(thread) {
    let max = 0
    for (const entry of thread.entries) {
      const d = getEntryDepth(thread, entry.id)
      if (d > max) max = d
    }
    return max
  }

  function getThreadScore(thread) {
    if (thread.entries.length === 0) return 0
    const total = thread.entries.reduce((sum, e) => sum + e.score, 0)
    return +(total / thread.entries.length).toFixed(2)
  }

  function getChildren(thread, parentId) {
    return thread.entries.filter(e => e.parentId === parentId)
  }

  function totalEntries() {
    return threads.reduce((s, t) => s + t.entries.length, 0)
  }

  // IMPROVEMENT 3: Count all descendants in the subtree rooted at entryId
  function countDescendants(thread, entryId) {
    const directChildren = getChildren(thread, entryId)
    let count = directChildren.length
    for (const child of directChildren) {
      count += countDescendants(thread, child.id)
    }
    return count
  }

  // IMPROVEMENT 7: Find the highest-scoring leaf node in the thread
  function getBestBranchScore(thread) {
    if (thread.entries.length === 0) return 0
    let bestScore = 0
    let hasLeaf = false
    for (const entry of thread.entries) {
      if (getChildren(thread, entry.id).length === 0) {
        hasLeaf = true
        if (entry.score > bestScore) bestScore = entry.score
      }
    }
    return hasLeaf ? +bestScore.toFixed(2) : 0
  }

  // ═══════════════ PERSISTENCE (localStorage) ═══════════════

  function save() {
    try {
      localStorage.setItem('qw_threads', JSON.stringify(threads))
    } catch (_) { /* quota exceeded — ignore */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem('qw_threads')
      if (raw) {
        threads = JSON.parse(raw)
        threads.forEach(t => {
          t.createdAt = new Date(t.createdAt)
          t.entries.forEach(e => { e.createdAt = new Date(e.createdAt) })
        })
      }
    } catch (_) {
      threads = []
    }
  }

  // ═══════════════ RENDER: SIDEBAR ═══════════════

  function renderSidebar(filter = '') {
    const filtered = filter
      ? threads.filter(t => t.title.toLowerCase().includes(filter.toLowerCase()))
      : threads

    dom.threadList.innerHTML = ''
    dom.sidebarCount.textContent = threads.length
    dom.threadCount.textContent = threads.length
    dom.entryCount.textContent = totalEntries()

    if (threads.length === 0) {
      dom.sidebarEmpty.classList.remove('hidden')
      dom.threadList.style.display = 'none'
      return
    }

    dom.sidebarEmpty.classList.add('hidden')
    dom.threadList.style.display = 'block'

    // IMPROVEMENT 2: Sort by selected mode
    let sorted
    if (sidebarSort === 'score') {
      sorted = [...filtered].sort((a, b) => {
        const scoreDiff = getThreadScore(b) - getThreadScore(a)
        if (scoreDiff !== 0) return scoreDiff
        return b.createdAt - a.createdAt
      })
    } else {
      sorted = [...filtered].sort((a, b) => b.createdAt - a.createdAt)
    }

    sorted.forEach(thread => {
      const item = document.createElement('div')
      item.className = 'thread-list-item' + (thread.id === activeThread ? ' active' : '')
      item.innerHTML = `
        <div class="thread-item-title">${escapeHtml(thread.title)}</div>
        <div class="thread-item-meta">
          <span>⊙ ${thread.entries.length}</span>
          <span>↕ ${getThreadMaxDepth(thread)}</span>
          <span>${timeAgo(thread.createdAt)}</span>
        </div>
      `
      item.addEventListener('click', () => openThread(thread.id))
      dom.threadList.appendChild(item)
    })
  }

  // ═══════════════ RENDER: TREE ═══════════════

  function renderTree() {
    const thread = getThread(activeThread)
    if (!thread) return

    dom.threadTitle.textContent = thread.title
    dom.threadDepth.textContent = `Depth: ${getThreadMaxDepth(thread)}`
    dom.threadEntries.textContent = `Entries: ${thread.entries.length}`
    // IMPROVEMENT 7: Show best leaf score instead of average
    dom.threadScore.textContent = `Best leaf: ${getBestBranchScore(thread)}`

    dom.treeContainer.innerHTML = ''

    // Find root entries (no parent)
    const roots = thread.entries.filter(e => !e.parentId)
    roots.forEach(root => {
      dom.treeContainer.appendChild(buildNodeDOM(thread, root, 0))
    })
  }

  function buildNodeDOM(thread, entry, depth) {
    const isCollapsed = getCollapsed().has(entry.id)   // IMPROVEMENT 8
    const children = getChildren(thread, entry.id)
    const isMuted = entry.score < 0.3
    const canReply = depth < MAX_DEPTH - 1 && !isMuted
    const isRoot = !entry.parentId

    const wrapper = document.createElement('div')
    wrapper.className = 'tree-node'
    wrapper.setAttribute('data-entry-id', entry.id)   // IMPROVEMENT 5
    wrapper.style.animationDelay = `${depth * 0.05}s`

    const card = document.createElement('div')
    card.className = 'node-card' + (isRoot ? ' root-node' : '') + (isMuted ? ' muted-node' : '')

    // Depth indicator
    const depthBadge = document.createElement('div')
    depthBadge.className = 'node-depth-indicator'
    depthBadge.textContent = `d${depth}`
    card.appendChild(depthBadge)

    // Content: highlight question marks
    const contentDiv = document.createElement('div')
    contentDiv.className = 'node-content'
    contentDiv.innerHTML = highlightQuestions(escapeHtml(entry.content))
    card.appendChild(contentDiv)

    // Footer
    const footer = document.createElement('div')
    footer.className = 'node-footer'

    // Scores
    const scores = document.createElement('div')
    scores.className = 'node-scores'
    scores.innerHTML = `
      <span class="score-badge ${scoreClass(entry.score)}">${entry.score.toFixed(2)}</span>
      <span class="node-time">${timeAgo(entry.createdAt)}</span>
    `
    footer.appendChild(scores)

    // Actions
    const actions = document.createElement('div')
    actions.className = 'node-actions'

    if (canReply) {
      const replyBtn = document.createElement('button')
      replyBtn.className = 'btn-reply'
      replyBtn.innerHTML = '<span>↩</span><span>Reply</span>'
      replyBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        openCompose(entry.id)
      })
      actions.appendChild(replyBtn)
    } else if (depth >= MAX_DEPTH - 1) {
      const label = document.createElement('span')
      label.className = 'depth-blocked-label'
      label.textContent = 'Max depth reached'
      actions.appendChild(label)
    } else if (isMuted) {
      const label = document.createElement('span')
      label.className = 'depth-blocked-label'
      label.textContent = 'Score too low'
      actions.appendChild(label)
    }

    if (children.length > 0) {
      // IMPROVEMENT 3: Show total descendant count instead of direct children count
      const descendantCount = countDescendants(thread, entry.id)
      const collapseBtn = document.createElement('button')
      collapseBtn.className = 'btn-collapse'
      collapseBtn.innerHTML = isCollapsed
        ? `<span>▸</span><span>${descendantCount}</span>`
        : `<span>▾</span><span>${descendantCount}</span>`
      collapseBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        if (getCollapsed().has(entry.id)) {   // IMPROVEMENT 8
          getCollapsed().delete(entry.id)
        } else {
          getCollapsed().add(entry.id)
        }
        renderTree()
      })
      actions.appendChild(collapseBtn)
    }

    // IMPROVEMENT 1: Delete thread button on root nodes
    if (isRoot) {
      const deleteBtn = document.createElement('button')
      deleteBtn.className = 'btn-delete-thread'
      deleteBtn.textContent = 'Delete thread'
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        if (confirm('Delete this thread and all its replies? This cannot be undone.')) {
          threads = threads.filter(t => t.id !== activeThread)
          save()
          showWelcome()
          renderSidebar()
        }
      })
      actions.appendChild(deleteBtn)
    }

    footer.appendChild(actions)
    card.appendChild(footer)
    wrapper.appendChild(card)

    // Children
    if (children.length > 0 && !isCollapsed) {
      const childContainer = document.createElement('div')
      childContainer.className = 'tree-children'
      // Sort children by score desc
      const sorted = [...children].sort((a, b) => b.score - a.score)
      sorted.forEach(child => {
        childContainer.appendChild(buildNodeDOM(thread, child, depth + 1))
      })
      wrapper.appendChild(childContainer)
    }

    return wrapper
  }

  function highlightQuestions(html) {
    // Highlight sentences ending with ?
    return html.replace(/([^.!?\n]*\?)/g, '<span class="question-highlight">$1</span>')
  }

  function escapeHtml(text) {
    const div = document.createElement('div')
    div.textContent = text
    return div.innerHTML
  }

  // ═══════════════ NAVIGATION ═══════════════

  function openThread(threadId) {
    activeThread = threadId
    dom.welcomeScreen.classList.add('welcome-hidden')
    dom.welcomeScreen.classList.remove('welcome-visible')
    dom.threadView.classList.remove('thread-hidden')
    renderTree()
    renderSidebar(dom.threadSearch.value)
  }

  function showWelcome() {
    activeThread = null
    dom.welcomeScreen.classList.remove('welcome-hidden')
    dom.welcomeScreen.classList.add('welcome-visible')
    dom.threadView.classList.add('thread-hidden')
    renderSidebar(dom.threadSearch.value)
  }

  // ═══════════════ COMPOSE MODAL ═══════════════

  function openCompose(parentEntryId = null) {
    replyTarget = parentEntryId

    if (parentEntryId) {
      const thread = getThread(activeThread)
      const parent = getEntry(thread, parentEntryId)
      dom.modalTitle.textContent = 'Reply with a Question'
      dom.replyContext.classList.add('visible')
      dom.replyPreview.textContent = truncate(parent.content, 140)
    } else {
      dom.modalTitle.textContent = 'Start a New Thread'
      dom.replyContext.classList.remove('visible')
    }

    dom.textarea.value = ''
    resetTimer()
    updateValidation()
    dom.modalOverlay.classList.add('modal-visible')

    // Focus after animation
    setTimeout(() => dom.textarea.focus(), 300)
  }

  function closeCompose() {
    dom.modalOverlay.classList.remove('modal-visible')
    clearInterval(timerInterval)
    timerInterval = null
    timerStart = null
    timerDone = false
    replyTarget = null
  }

  // ═══════════════ REFLECTION TIMER ═══════════════

  function startTimer() {
    if (timerStart) return // already started
    timerStart = Date.now()
    timerDone = false

    dom.timerRingCtr.classList.add('timer-active')
    dom.timerRingProg.classList.remove('timer-done')

    const circumference = 2 * Math.PI * 34 // r=34

    timerInterval = setInterval(() => {
      const elapsed = (Date.now() - timerStart) / 1000
      const remaining = Math.max(0, REFLECTION_DELAY - elapsed)
      const progress = Math.min(elapsed / REFLECTION_DELAY, 1)

      dom.timerRingText.textContent = Math.ceil(remaining)
      dom.timerRingProg.style.strokeDashoffset = circumference * (1 - progress)
      dom.timerDisplay.textContent = `${Math.ceil(remaining)}s`

      if (remaining <= 0 && !timerDone) {
        timerDone = true
        clearInterval(timerInterval)
        dom.timerRingProg.classList.add('timer-done')
        dom.timerRingText.textContent = '✓'
        dom.timerDisplay.textContent = 'Ready'
        updateIndicator(dom.indTimer, true, '✓', 'Reflection complete')
        updateValidation()
      }
    }, 250)
  }

  function resetTimer() {
    clearInterval(timerInterval)
    timerInterval = null
    timerStart = null
    timerDone = false
    dom.timerRingCtr.classList.remove('timer-active')
    dom.timerRingProg.style.strokeDashoffset = 213.6
    dom.timerRingProg.classList.remove('timer-done')
    dom.timerRingText.textContent = REFLECTION_DELAY
    dom.timerDisplay.textContent = `${REFLECTION_DELAY}s`
    updateIndicator(dom.indTimer, false, '⏳', `Reflection timer: ${REFLECTION_DELAY}s`)
  }

  // ═══════════════ VALIDATION ═══════════════

  function updateIndicator(el, pass, icon, text) {
    const iconEl = el.querySelector('.ind-icon')
    const textEl = el.querySelector('.ind-text')
    iconEl.className = `ind-icon ${pass ? 'ind-pass' : 'ind-fail'}`
    iconEl.textContent = icon
    textEl.innerHTML = text
  }

  function updateValidation() {
    const text = dom.textarea.value
    const wc = wordCount(text)
    const hasQ = containsQuestion(text)
    const rem = remainingSubmissions()
    const rateLimitOk = rem > 0

    // Update indicators
    updateIndicator(dom.indQuestion, hasQ, hasQ ? '✓' : '✕',
      hasQ ? 'Contains a question ✓' : 'Must contain a question (?)')
    updateIndicator(dom.indWordcount, wc >= MIN_WORD_COUNT,
      wc >= MIN_WORD_COUNT ? '✓' : '✕',
      `${wc} / ${MIN_WORD_COUNT} words${wc >= MIN_WORD_COUNT ? ' ✓' : ''}`)
    updateIndicator(dom.indRatelimit, rateLimitOk,
      rateLimitOk ? '✓' : '✕',
      `Rate limit: ${rem} remaining`)

    dom.wordCountDisp.textContent = `${wc} words`
    dom.charCountDisp.textContent = `${text.length} / 2000`

    // IMPROVEMENT 6: Word count live feedback colour
    if (wc === 0) {
      dom.wordCountDisp.style.color = 'var(--text-dim)'
    } else if (wc < MIN_WORD_COUNT) {
      dom.wordCountDisp.style.color = 'var(--red)'
    } else if (wc < 15) {
      dom.wordCountDisp.style.color = 'var(--amber)'
    } else {
      dom.wordCountDisp.style.color = 'var(--green)'
    }

    // Submit button
    const valid = hasQ && wc >= MIN_WORD_COUNT && timerDone && rateLimitOk
    dom.btnSubmit.disabled = !valid
  }

  // ═══════════════ SUBMIT ═══════════════

  function handleSubmit() {
    const text = dom.textarea.value.trim()
    if (!text) return

    // Final checks
    if (!containsQuestion(text)) {
      toast('Your entry must contain a question.', 'error')
      return
    }
    if (wordCount(text) < MIN_WORD_COUNT) {
      toast(`Minimum ${MIN_WORD_COUNT} words required.`, 'error')
      return
    }
    if (!timerDone) {
      toast('Please wait for the reflection timer to complete.', 'warning')
      return
    }
    if (!canSubmit()) {
      toast('Rate limit reached. Please wait before submitting again.', 'warning')
      return
    }

    const score = reflectionScore(text)
    recordSubmission()

    if (replyTarget) {
      // Reply to existing entry
      const thread = getThread(activeThread)
      const newEntry = {
        id: uuid(),
        parentId: replyTarget,
        content: text,
        score: score,
        containsQuestion: true,
        wordCount: wordCount(text),
        createdAt: new Date(),
      }
      thread.entries.push(newEntry)
      save()
      closeCompose()
      renderTree()
      renderSidebar(dom.threadSearch.value)
      toast('Reply submitted successfully!', 'success')
      // IMPROVEMENT 5: Auto-scroll to newly added entry
      setTimeout(() => {
        const el = dom.treeContainer.querySelector('[data-entry-id="' + newEntry.id + '"]')
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 50)
    } else {
      // New thread
      const threadId = uuid()
      const rootEntry = {
        id: uuid(),
        parentId: null,
        content: text,
        score: score,
        containsQuestion: true,
        wordCount: wordCount(text),
        createdAt: new Date(),
      }
      const newThread = {
        id: threadId,
        title: truncate(text, 100),
        entries: [rootEntry],
        createdAt: new Date(),
      }
      threads.push(newThread)
      save()
      closeCompose()
      openThread(threadId)
      toast('Thread created!', 'success')
    }
  }

  // ═══════════════ EVENT BINDINGS ═══════════════

  // New thread buttons
  dom.btnNewThread.addEventListener('click', () => openCompose(null))
  dom.btnWelcome.addEventListener('click', () => openCompose(null))

  // Modal close
  dom.modalClose.addEventListener('click', closeCompose)
  dom.modalOverlay.addEventListener('click', (e) => {
    if (e.target === dom.modalOverlay) closeCompose()
  })

  // Escape key + IMPROVEMENT 4: N shortcut for new thread
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCompose()
    // IMPROVEMENT 4: N to open new thread when modal is not open and not typing in an input/textarea
    if (e.key === 'n' && !dom.modalOverlay.classList.contains('modal-visible')) {
      const tag = document.activeElement.tagName
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
        openCompose(null)
      }
    }
  })

  // Textarea
  dom.textarea.addEventListener('input', () => {
    startTimer()
    updateValidation()
  })

  // Submit
  dom.btnSubmit.addEventListener('click', handleSubmit)

  // Ctrl+Enter submit
  dom.textarea.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !dom.btnSubmit.disabled) {
      handleSubmit()
    }
  })

  // Search
  dom.threadSearch.addEventListener('input', () => {
    renderSidebar(dom.threadSearch.value)
  })

  // Logo click — back to welcome
  $('logo').addEventListener('click', showWelcome)

  // IMPROVEMENT 2: Sort toggle button
  dom.sortToggle.addEventListener('click', () => {
    sidebarSort = sidebarSort === 'recent' ? 'score' : 'recent'
    dom.sortToggle.textContent = sidebarSort === 'recent' ? 'Sort: Recent' : 'Sort: Score'
    renderSidebar(dom.threadSearch.value)
  })

  // ═══════════════ SEED DATA (demo) ═══════════════

  function seedDemo() {
    if (threads.length > 0) return // don't overwrite user data

    const now = Date.now()

    const t1 = {
      id: uuid(),
      title: 'Why do we default to solving problems instead of understanding them first?',
      createdAt: new Date(now - 3600000),
      entries: [],
    }

    const root1 = {
      id: uuid(),
      parentId: null,
      content: 'Why do we default to solving problems instead of understanding them first? Is it because our education system rewards answers over questions, or is it something deeper in how humans process uncertainty?',
      score: 0.82,
      containsQuestion: true,
      wordCount: 33,
      createdAt: new Date(now - 3600000),
    }

    const reply1 = {
      id: uuid(),
      parentId: root1.id,
      content: 'Could it be that sitting with an unsolved problem feels like failure, and our brains are wired to resolve cognitive dissonance as quickly as possible? What if the discomfort IS the thinking?',
      score: 0.76,
      containsQuestion: true,
      wordCount: 32,
      createdAt: new Date(now - 3200000),
    }

    const reply2 = {
      id: uuid(),
      parentId: root1.id,
      content: 'What role does corporate culture play in this? Most organizations measure output, not understanding — does that train people to skip the "why" and jump to the "how"?',
      score: 0.72,
      containsQuestion: true,
      wordCount: 30,
      createdAt: new Date(now - 2900000),
    }

    const reply3 = {
      id: uuid(),
      parentId: reply1.id,
      content: 'If discomfort is the thinking, then are tools that make learning "frictionless" actually undermining deep understanding? What does productive struggle really look like?',
      score: 0.68,
      containsQuestion: true,
      wordCount: 25,
      createdAt: new Date(now - 2400000),
    }

    const reply4 = {
      id: uuid(),
      parentId: reply2.id,
      content: 'How would you design an organization that actually rewards question-asking over answer-giving? Has anyone tried this at scale?',
      score: 0.64,
      containsQuestion: true,
      wordCount: 20,
      createdAt: new Date(now - 2000000),
    }

    const reply5 = {
      id: uuid(),
      parentId: reply3.id,
      content: 'Is the opposite true too — can too much friction become an obstacle that prevents people from engaging at all? Where is the line between productive struggle and frustration?',
      score: 0.7,
      containsQuestion: true,
      wordCount: 30,
      createdAt: new Date(now - 1800000),
    }

    t1.entries = [root1, reply1, reply2, reply3, reply4, reply5]

    // Second thread
    const t2 = {
      id: uuid(),
      title: 'What would social media look like if it optimized for understanding instead of engagement?',
      createdAt: new Date(now - 7200000),
      entries: [],
    }

    const root2 = {
      id: uuid(),
      parentId: null,
      content: 'What would social media look like if it optimized for understanding instead of engagement? Would anyone actually use it, or is the attention economy too deeply embedded in how we interact online?',
      score: 0.78,
      containsQuestion: true,
      wordCount: 33,
      createdAt: new Date(now - 7200000),
    }

    const r2reply1 = {
      id: uuid(),
      parentId: root2.id,
      content: 'What if the question isn\'t "would anyone use it" but "who would stay"? Maybe the users who leave engagement-optimized platforms are exactly the ones who\'d thrive here?',
      score: 0.74,
      containsQuestion: true,
      wordCount: 29,
      createdAt: new Date(now - 6800000),
    }

    const r2reply2 = {
      id: uuid(),
      parentId: root2.id,
      content: 'Could a platform like this only work if it deliberately stays small? Does scale itself corrupt the quality of discourse, regardless of the platform design?',
      score: 0.66,
      containsQuestion: true,
      wordCount: 26,
      createdAt: new Date(now - 6500000),
    }

    t2.entries = [root2, r2reply1, r2reply2]

    threads.push(t1, t2)
    save()
  }

  // ═══════════════ INIT ═══════════════

  function init() {
    load()
    seedDemo()
    renderSidebar()

    if (threads.length > 0) {
      showWelcome()
    }

    // Periodic rate-limit indicator refresh
    setInterval(() => {
      if (dom.modalOverlay.classList.contains('modal-visible')) {
        updateValidation()
      }
    }, 1000)
  }

  init()
})()
