import { useState } from 'react'
import { loadGeminiSettings } from './lib/gemini'
import { GeminiContext, GeminiSettingsModal } from './components/GeminiSettingsModal'
import { loadProgress, saveProgress } from './lib/storage'
import type { UserProgress } from './types/toukei'
import { LESSONS } from './data/lessons'
import { QUIZZES } from './data/quizzes'
import { labs } from './components/shared'
import { LessonView } from './components/LessonView'
import { QuizView } from './components/QuizView'
import { BackupModal } from './components/BackupModal'
import { GlossaryView } from './components/GlossaryView'
import { VisualizersView } from './components/VisualizersView'
import { SpssLabView } from './components/SpssLabView'
const tabs = {
  lesson: '学习路径',
  tools: '互动实验室',
  quiz: '日语读表刷题',
  lab: 'SPSS 实操',
  words: '中日术语大全',
}
type Tab = keyof typeof tabs
export default function App() {
  const [settings, setSettings] = useState(loadGeminiSettings)
  const [aiModal, setAiModal] = useState(false)
  const [revision, setRevision] = useState(0)
  const [progress, set] = useState(loadProgress),
    [warning, setWarning] = useState(false),
    [modal, setModal] = useState(false)
  const [tab, setTab] = useState<Tab>('lesson'),
    [ids, setIds] = useState({
      lesson: LESSONS[0].id,
      lab: labs[0].id,
      quiz: '',
      tools: '',
      words: '',
    })
  function go(next: Tab, id?: string) {
    setTab(next)
    if (id !== undefined || next === 'quiz') setIds({ ...ids, [next]: id ?? '' })
    window.scrollTo(0, 0)
  }
  function update(p: UserProgress) {
    set(p)
    setWarning(!saveProgress(p))
  }
  const props = { progress, update, go, id: ids[tab] }
  const View = {
    lesson: LessonView,
    tools: VisualizersView,
    quiz: QuizView,
    lab: SpssLabView,
    words: GlossaryView,
  }[tab]
  return (
    <GeminiContext.Provider value={{ settings, revision, open: () => setAiModal(true) }}>
      <header>
        <div className="bar">
          <b className="brand">
            <i>Σ</i> 統計学ラボ
          </b>
          <div className="stats">
            课程 {progress.completedLessonIds.length}/{LESSONS.length}　答题{' '}
            {new Set(progress.quizHistory.map((a) => a.quizId)).size}/{QUIZZES.length}　错题{' '}
            {progress.wrongQuizIds.length}　实操 {progress.completedLabIds.length}/{labs.length}
          </div>
          <div className="ai-actions">
            <button onClick={() => setAiModal(true)}>
              {settings.apiKey && <span className="ai-dot" aria-label="已配置" />}AI 设置
            </button>
            <button onClick={() => setModal(true)}>进度备份</button>
          </div>
        </div>
        <nav>
          {(Object.keys(tabs) as Tab[]).map((k) => (
            <button key={k} aria-current={tab === k} onClick={() => go(k)}>
              {tabs[k]}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {warning && <p className="bad">浏览器保存失败，请导出备份。</p>}
        <View key={tab + ids[tab]} {...props} />
      </main>
      {modal && (
        <BackupModal
          progress={progress}
          close={() => setModal(false)}
          restore={(p) => {
            update(p)
            setModal(false)
            go('lesson')
          }}
        />
      )}
      {aiModal && <GeminiSettingsModal settings={settings} close={saved => {
        if (saved) {
          setSettings(saved)
          setRevision(n => n + 1)
        }
        setAiModal(false)
      }} />}
    </GeminiContext.Provider>
  )
}
