import { useState, useRef, useEffect, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import TurndownService from 'turndown'

function countWords(text) {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).filter(Boolean).length
}

function formatTimestamp(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

function formatDateLabel(date) {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function buildFilename(date, ext) {
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `writedown-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}.${ext}`
  )
}

const IconPen = () => (
  <svg viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9.5 2L12 4.5L5 11.5H2.5V9L9.5 2Z" stroke="#FAFAF9" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

const IconChevron = ({ className }) => (
  <svg className={className} viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 4.5L6 7.5L9 4.5" stroke="#FAFAF9" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

const IconTxt = () => (
  <svg viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="1" width="10" height="12" rx="2" stroke="#3B82F6" strokeWidth="1.25"/>
    <path d="M5 5H9M5 7.5H9M5 10H7.5" stroke="#3B82F6" strokeWidth="1" strokeLinecap="round"/>
  </svg>
)

const IconMd = () => (
  <svg viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="1" width="10" height="12" rx="2" stroke="#22C55E" strokeWidth="1.25"/>
    <path d="M4.5 9.5V4.5L6.5 7L8.5 4.5V9.5M10 7H9" stroke="#22C55E" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

const IconLocal = () => (
  <svg viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 11V4.5L7 2L12 4.5V11H2Z" stroke="#F97316" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M5 11V7.5H9V11" stroke="#F97316" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

const IconList = () => (
  <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" width="14" height="14">
    <path d="M3 4.5H13M3 8H13M3 11.5H9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
  </svg>
)

const IconX = () => (
  <svg viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" width="12" height="12">
    <path d="M3 3L11 11M11 3L3 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
)

const IconInbox = () => (
  <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" width="22" height="22">
    <path d="M7 28L13 16H27L33 28H7Z" stroke="#C4C4C2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7 28H33V32H7V28Z" stroke="#C4C4C2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M16.5 24H23.5" stroke="#C4C4C2" strokeWidth="2" strokeLinecap="round"/>
  </svg>
)

const IconTrash = () => (
  <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" width="14" height="14">
    <path d="M2.5 4H13.5M5 4V2.5C5 2.22386 5.22386 2 5.5 2H10.5C10.7761 2 11 2.22386 11 2.5V4M6.5 7V11M9.5 7V11M3.5 4L4.35 12.5C4.42 13.33 5.11 14 5.95 14H10.05C10.89 14 11.58 13.33 11.65 12.5L12.5 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

function Toast({ message, onDone }) {
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const fade = setTimeout(() => setFading(true), 2200)
    const done = setTimeout(() => onDone(), 2600)
    return () => { clearTimeout(fade); clearTimeout(done) }
  }, [onDone])

  return (
    <div className={`toast${fading ? ' fade-out' : ''}`}>
      <span className="toast-dot" />
      {message}
    </div>
  )
}

function SavedDrawer({ entries, onClose, onRestore, onDeleteClick }) {
  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <aside className="drawer" role="complementary" aria-label="Saved entries">
        <div className="drawer-header">
          <span className="drawer-title">Saved entries</span>
          <button className="btn-close" onClick={onClose} aria-label="Close drawer">
            <IconX />
          </button>
        </div>

        <div className="drawer-list">
          {entries.length === 0 ? (
            <div className="drawer-empty">
              <div className="drawer-empty-icon">
                <IconInbox />
              </div>
              <p>No saved entries yet</p>
            </div>
          ) : (
            [...entries].reverse().map((entry) => (
              <div key={entry.id} className="drawer-item-container">
                <button
                  className="drawer-entry"
                  onClick={() => onRestore(entry)}
                  aria-label={`Restore entry from ${entry.label}`}
                >
                  <div className="drawer-entry-meta">
                    <span className="drawer-entry-date">{entry.label}</span>
                    <span className="drawer-entry-words">{entry.wordCount} words</span>
                  </div>
                  <p className="drawer-entry-preview">{entry.text}</p>
                  <p className="drawer-entry-restore">Click to restore →</p>
                </button>
                <button
                  className="btn-delete"
                  onClick={(e) => { e.stopPropagation(); onDeleteClick(entry); }}
                  aria-label="Delete entry"
                >
                  <IconTrash />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>
    </>
  )
}

export default function FreewriteCanvas() {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [drawerOpen, setDrawerOpen]   = useState(false)
  const [entryToDelete, setEntryToDelete] = useState(null)
  const [savedEntries, setSavedEntries] = useState(() => {
    try {
      const stored = localStorage.getItem('writedown-entries')
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  })
  const [toasts, setToasts]           = useState([])
  const [wordCount, setWordCount]     = useState(0)
  const [isEmpty, setIsEmpty]         = useState(true)

  const dropdownRef    = useRef(null)
  const saveButtonRef  = useRef(null)
  const customCaretRef = useRef(null)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Just start writing…',
        emptyEditorClass: 'is-editor-empty',
      }),
    ],
    content: '',
    editorProps: {
      attributes: {
        class: 'write-textarea',
        spellcheck: 'true',
      },
    },
    onUpdate: ({ editor }) => {
      setWordCount(countWords(editor.getText()))
      setIsEmpty(editor.isEmpty)
    },
  })

  useEffect(() => {
    if (editor && !editor.isFocused) {
      editor.commands.focus()
    }
  }, [editor])

  useEffect(() => {
    try {
      localStorage.setItem('writedown-entries', JSON.stringify(savedEntries))
    } catch {

    }
  }, [savedEntries])

  const updateCaret = useCallback(() => {
    if (!editor || !customCaretRef.current) return
    const el = customCaretRef.current

    if (!editor.isFocused) {
      el.style.display = 'none'
      return
    }

    const { state, view } = editor
    const { selection } = state

    if (!selection.empty) {
      el.style.display = 'none'
      return
    }

    try {
      const coords = view.coordsAtPos(selection.from)
      let top = coords.top
      let height = coords.bottom - coords.top

      if (height <= 0 || height > 50) height = 24

      if (selection.$from.parent.textContent === '') {
        const isHeading = selection.$from.parent.type.name === 'heading'
        const reduction = isHeading ? 0.1 : 0.25
        const offset = height * reduction
        height -= offset
        top += offset / 2
      }
      
      el.style.display = 'block'
      el.style.top = `${top}px`
      el.style.left = `${coords.left}px`
      el.style.height = `${height}px`

      el.style.animation = 'none'
      void el.offsetWidth // trigger reflow
      el.style.animation = 'caret-blink 1.2s ease-in-out infinite'
    } catch (e) {
      el.style.display = 'none'
    }
  }, [editor])

  useEffect(() => {
    if (!editor) return

    editor.on('update', updateCaret)
    editor.on('selectionUpdate', updateCaret)
    editor.on('focus', updateCaret)
    editor.on('blur', updateCaret)

    const handleScroll = () => requestAnimationFrame(updateCaret)
    window.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', handleScroll)

    setTimeout(updateCaret, 50)

    return () => {
      editor.off('update', updateCaret)
      editor.off('selectionUpdate', updateCaret)
      editor.off('focus', updateCaret)
      editor.off('blur', updateCaret)
      window.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', handleScroll)
    }
  }, [editor, updateCaret])

  useEffect(() => {
    if (!dropdownOpen) return
    const handler = (e) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target) &&
        saveButtonRef.current && !saveButtonRef.current.contains(e.target)
      ) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [dropdownOpen])

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false)
        setDrawerOpen(false)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const addToast = useCallback((message) => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, message }])
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const handleSaveAs = useCallback((format) => {
    if (!editor) return

    const now       = new Date()
    const timestamp = formatTimestamp(now)
    const filename  = buildFilename(now, format)

    const rawText = editor.getText()

    let content
    if (format === 'txt') {
      content = `${timestamp}\n${'─'.repeat(40)}\n\n${rawText}`
      downloadBlob(content, filename, 'text/plain')
      addToast('Saved as .txt')
    } else if (format === 'md') {
      const turndownService = new TurndownService({
        headingStyle: 'atx',
        codeBlockStyle: 'fenced',
      })
      const markdown = turndownService.turndown(editor.getHTML())
      content = `---\ndate: ${timestamp}\nwords: ${wordCount}\n---\n\n${markdown}`
      downloadBlob(content, filename, 'text/markdown')
      addToast('Saved as .md')
    } else if (format === 'local') {
      const entry = {
        id:        now.getTime(),
        timestamp: now.toISOString(),
        label:     formatDateLabel(now),
        text:      rawText,
        html:      editor.getHTML(),
        wordCount,
      }
      setSavedEntries((prev) => [...prev, entry])
      addToast('Saved locally')
    }

    setDropdownOpen(false)
  }, [editor, wordCount, addToast])

  const handleRestore = useCallback((entry) => {
    if (editor) {
      editor.commands.setContent(entry.html || entry.text)
      setWordCount(entry.wordCount)
      setIsEmpty(countWords(entry.text) === 0)
    }
    setDrawerOpen(false)
    addToast('Entry restored')
    setTimeout(() => editor?.commands.focus(), 100)
  }, [addToast, editor])

  const confirmDelete = useCallback(() => {
    if (!entryToDelete) return
    setSavedEntries((prev) => prev.filter((e) => e.id !== entryToDelete.id))
    setEntryToDelete(null)
    addToast('Entry deleted')
  }, [entryToDelete, addToast])

  const wordLabel = wordCount === 0
    ? 'Start writing...'
    : `${wordCount.toLocaleString()} ${wordCount === 1 ? 'word' : 'words'}`

  return (
    <div className="writedown-root">

      
      <header className="topbar">
        <div className="topbar-logo">
          <div className="topbar-logo-mark">
            <IconPen />
          </div>
          <span className="topbar-logo-name">writedown</span>
        </div>

        <div className="topbar-actions">
          
          <button
            id="open-drawer-btn"
            className="btn-ghost"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label="Open saved entries"
          >
            <IconList />
            Saved
            {savedEntries.length > 0 && (
              <span className="count-badge">{savedEntries.length}</span>
            )}
          </button>

          
          <div className="save-container">
            <button
              id="save-btn"
              ref={saveButtonRef}
              className="btn-save"
              disabled={isEmpty}
              onClick={() => setDropdownOpen((v) => !v)}
              aria-haspopup="true"
              aria-expanded={dropdownOpen}
            >
              Save
              <IconChevron className={`btn-save-chevron${dropdownOpen ? ' open' : ''}`} />
            </button>

            {dropdownOpen && (
              <div
                ref={dropdownRef}
                className="save-dropdown"
                role="menu"
                aria-label="Save options"
              >
                <button
                  id="save-txt-btn"
                  className="dropdown-item"
                  role="menuitem"
                  onClick={() => handleSaveAs('txt')}
                >
                  <div className="dropdown-item-icon txt">
                    <IconTxt />
                  </div>
                  <div className="dropdown-item-label">
                    <span className="dropdown-item-title">Plain text</span>
                    <span className="dropdown-item-sub">Download .txt</span>
                  </div>
                </button>

                <button
                  id="save-md-btn"
                  className="dropdown-item"
                  role="menuitem"
                  onClick={() => handleSaveAs('md')}
                >
                  <div className="dropdown-item-icon md">
                    <IconMd />
                  </div>
                  <div className="dropdown-item-label">
                    <span className="dropdown-item-title">Markdown</span>
                    <span className="dropdown-item-sub">Download .md</span>
                  </div>
                </button>

                <div className="dropdown-divider" />

                <button
                  id="save-local-btn"
                  className="dropdown-item"
                  role="menuitem"
                  onClick={() => handleSaveAs('local')}
                >
                  <div className="dropdown-item-icon local">
                    <IconLocal />
                  </div>
                  <div className="dropdown-item-label">
                    <span className="dropdown-item-title">Save locally</span>
                    <span className="dropdown-item-sub">Keep in this session</span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      
      <main className="canvas-wrapper">
        <EditorContent editor={editor} className="editor-container" />
        <div ref={customCaretRef} className="custom-caret" />
      </main>

      
      <footer className="footer">
        <span className={`word-count${!isEmpty ? ' has-content' : ''}`} aria-live="polite">
          {wordLabel}
        </span>
      </footer>

      
      {drawerOpen && (
        <SavedDrawer
          entries={savedEntries}
          onClose={() => setDrawerOpen(false)}
          onRestore={handleRestore}
          onDeleteClick={setEntryToDelete}
        />
      )}

      {entryToDelete && (
        <div className="modal-overlay" onClick={() => setEntryToDelete(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3 className="modal-title">Delete entry?</h3>
            <p className="modal-desc">
              Are you sure you want to delete this save from {entryToDelete.label}? This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setEntryToDelete(null)}>Cancel</button>
              <button className="btn-danger" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
      
      {toasts.length > 0 && (
        <div className="toast-container" role="status" aria-live="polite">
          {toasts.map((t) => (
            <Toast
              key={t.id}
              message={t.message}
              onDone={() => removeToast(t.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
