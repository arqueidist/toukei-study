import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadGeminiSettings } from './lib/gemini'
import { countFsrsDue } from './lib/fsrs'
import { useFsrsNow } from './lib/useFsrsNow'
import { loadProgress, saveProgress } from './lib/storage'
import { COUNTS, DEFAULT_LAB_ID, DEFAULT_LESSON_ID } from './data/meta'
import { formatHash, parseHash, TABS, type Tab } from './lib/route'
import {
  applyColorSchemeMeta,
  COLOR_SCHEME_STORAGE_KEY,
  getSystemColorScheme,
  readStoredColorScheme,
  resolveEffectiveColorScheme,
  toggleColorScheme,
} from './lib/theme'
import type { UserProgress } from './types/toukei'
import { GeminiContext } from './components/GeminiContext'
import { TabErrorBoundary } from './components/TabErrorBoundary'

const loadLessonView = () =>
  import('./components/LessonView').then((m) => ({ default: m.LessonView }))
const loadVisualizersView = () =>
  import('./components/VisualizersView').then((m) => ({ default: m.VisualizersView }))
const loadQuizView = () =>
  import('./components/QuizView').then((m) => ({ default: m.QuizView }))
const loadSpssLabView = () =>
  import('./components/SpssLabView').then((m) => ({ default: m.SpssLabView }))
const loadGlossaryView = () =>
  import('./components/GlossaryView').then((m) => ({ default: m.GlossaryView }))

const BackupModal = lazy(() =>
  import('./components/BackupModal').then((m) => ({ default: m.BackupModal })),
)
const GeminiSettingsModal = lazy(() =>
  import('./components/GeminiSettingsModal').then((m) => ({ default: m.GeminiSettingsModal })),
)

const VIEWS = {
  lesson: lazy(loadLessonView),
  tools: lazy(loadVisualizersView),
  quiz: lazy(loadQuizView),
  lab: lazy(loadSpssLabView),
  words: lazy(loadGlossaryView),
}

const PRELOADERS: Record<Tab, () => Promise<unknown>> = {
  lesson: loadLessonView,
  tools: loadVisualizersView,
  quiz: loadQuizView,
  lab: loadSpssLabView,
  words: loadGlossaryView,
}

function readInitialState() {
  const initial = parseHash(typeof window === 'undefined' ? '' : window.location.hash)
  const ids: Record<Tab, string> = {
    lesson: DEFAULT_LESSON_ID,
    lab: DEFAULT_LAB_ID,
    quiz: '',
    tools: '',
    words: '',
  }
  ids[initial.tab] = initial.id
  return { tab: initial.tab, ids }
}

export default function App() {
  const [settings, setSettings] = useState(loadGeminiSettings)
  const [aiModal, setAiModal] = useState(false)
  const [revision, setRevision] = useState(0)
  const [progress, setProgress] = useState(loadProgress)
  const [warning, setWarning] = useState(false)
  const [backupModal, setBackupModal] = useState(false)
  const [route, setRoute] = useState(readInitialState)
  const [themeOverride, setThemeOverride] = useState(readStoredColorScheme)
  const [systemTheme, setSystemTheme] = useState(getSystemColorScheme)
  const mainRef = useRef<HTMLElement>(null)

  const effectiveTheme = resolveEffectiveColorScheme(themeOverride, systemTheme)

  useEffect(() => {
    applyColorSchemeMeta(themeOverride)
  }, [themeOverride])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    const onMediaChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light')
    media?.addEventListener('change', onMediaChange)

    const onStorage = (e: StorageEvent) => {
      if (e.key === COLOR_SCHEME_STORAGE_KEY || e.key === null) {
        const next = readStoredColorScheme()
        setThemeOverride(next)
        applyColorSchemeMeta(next)
      }
    }
    window.addEventListener('storage', onStorage)

    const onHashChange = () => {
      if (window.location.hash === '#main-content') return
      const parsed = parseHash(window.location.hash)
      setRoute((prev) => ({
        tab: parsed.tab,
        ids: { ...prev.ids, [parsed.tab]: parsed.id },
      }))
    }
    window.addEventListener('hashchange', onHashChange)

    return () => {
      media?.removeEventListener('change', onMediaChange)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('hashchange', onHashChange)
    }
  }, [])

  const go = useCallback((next: Tab, id?: string) => {
    setRoute((prev) => {
      const nextId = id !== undefined ? id : next === 'quiz' ? '' : prev.ids[next]
      const nextHash = formatHash(next, nextId)
      if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash)
      }
      return {
        tab: next,
        ids: { ...prev.ids, [next]: nextId },
      }
    })
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
  }, [])

  const update = useCallback((p: UserProgress) => {
    setProgress(p)
    setWarning(!saveProgress(p))
  }, [])

  const answeredQuizCount = useMemo(
    () => new Set(progress.quizHistory.map((a) => a.quizId)).size,
    [progress.quizHistory],
  )

  const fsrsClock = useFsrsNow(progress.fsrsCards)

  const fsrsDueCount = useMemo(
    () => countFsrsDue(progress.fsrsCards, progress.wrongQuizIds, Math.max(fsrsClock, Date.now())),
    [fsrsClock, progress.fsrsCards, progress.wrongQuizIds],
  )

  const overallPercent = useMemo(() => {
    const done =
      progress.completedLessonIds.length +
      progress.completedLabIds.length +
      Math.min(answeredQuizCount, COUNTS.quizzes)
    const total = COUNTS.lessons + COUNTS.labs + COUNTS.quizzes
    return total ? Math.min(100, Math.round((100 * done) / total)) : 0
  }, [progress.completedLessonIds.length, progress.completedLabIds.length, answeredQuizCount])

  const geminiValue = useMemo(
    () => ({ settings, revision, open: () => setAiModal(true) }),
    [settings, revision],
  )

  const currentTab = route.tab
  const currentId = route.ids[currentTab]
  const View = VIEWS[currentTab]

  return (
    <GeminiContext.Provider value={geminiValue}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault()
          mainRef.current?.focus()
          mainRef.current?.scrollIntoView({ block: 'start' })
        }}
      >
        跳到正文
      </a>
      <header>
        <div className="bar">
          <button
            type="button"
            className="brand brand-btn"
            onClick={() => go('lesson', DEFAULT_LESSON_ID)}
            aria-label="統計学ラボ 返回学习路径"
          >
            <i>Σ</i> 統計学ラボ
          </button>
          <div className="stats" aria-label="学习总览">
            课程 {progress.completedLessonIds.length}/{COUNTS.lessons}　答题 {answeredQuizCount}/
            {COUNTS.quizzes}　错题 {progress.wrongQuizIds.length}　实操{' '}
            {progress.completedLabIds.length}/{COUNTS.labs}
            {fsrsDueCount > 0 && (
              <>
                {'　'}
                <button
                  type="button"
                  className="fsrs-header-pill"
                  onClick={() => go('quiz', 'fsrs')}
                  title="打开 FSRS 错题回炉模式"
                >
                  回炉到期 {fsrsDueCount}
                </button>
              </>
            )}
          </div>
          <div className="ai-actions">
            <button
              type="button"
              onClick={() => setThemeOverride(toggleColorScheme())}
              aria-label={effectiveTheme === 'dark' ? '切换为浅色主题' : '切换为深色主题'}
              title={
                themeOverride === null
                  ? `当前跟随系统（${effectiveTheme === 'dark' ? '深色' : '浅色'}），点击切换`
                  : `当前已锁定${effectiveTheme === 'dark' ? '深色' : '浅色'}，点击恢复/切换`
              }
            >
              {effectiveTheme === 'dark' ? '☀ 浅色' : '☾ 深色'}
            </button>
            <button type="button" onClick={() => setAiModal(true)}>
              {settings.apiKey && <span className="ai-dot" aria-label="已配置" />}AI 设置
            </button>
            <button type="button" onClick={() => setBackupModal(true)}>
              进度备份
            </button>
          </div>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${overallPercent}%` }} />
        </div>
        <nav aria-label="主导航">
          {(Object.keys(TABS) as Tab[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-current={currentTab === k ? 'page' : undefined}
              onMouseEnter={() => void PRELOADERS[k]()}
              onFocus={() => void PRELOADERS[k]()}
              onClick={() => go(k)}
            >
              {TABS[k]}
            </button>
          ))}
        </nav>
      </header>
      <main ref={mainRef} id="main-content" tabIndex={-1}>
        {warning && (
          <p role="alert" className="bad">
            浏览器保存失败，请导出备份。
          </p>
        )}
        <TabErrorBoundary resetKey={currentTab + ':' + currentId} onReset={() => go('lesson', DEFAULT_LESSON_ID)}>
          <Suspense
            fallback={
              <article className="loading-panel" aria-busy="true">
                <p>正在加载模块…</p>
              </article>
            }
          >
            <View key={currentTab + ':' + currentId} progress={progress} update={update} go={go} id={currentId} />
          </Suspense>
        </TabErrorBoundary>
      </main>
      {backupModal && (
        <Suspense fallback={null}>
          <BackupModal
            progress={progress}
            close={() => setBackupModal(false)}
            restore={(p) => {
              update(p)
              setBackupModal(false)
              go('lesson', DEFAULT_LESSON_ID)
            }}
          />
        </Suspense>
      )}
      {aiModal && (
        <Suspense fallback={null}>
          <GeminiSettingsModal
            settings={settings}
            close={(saved) => {
              if (saved) {
                setSettings(saved)
                setRevision((n) => n + 1)
              }
              setAiModal(false)
            }}
          />
        </Suspense>
      )}
    </GeminiContext.Provider>
  )
}
