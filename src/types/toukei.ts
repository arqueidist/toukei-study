import type { FsrsCardMap } from '../lib/fsrs'

export type StageId = 1 | 2 | 3
interface Topic {
  id: string
  stage: StageId
}
export interface SpssTableSpec {
  titleJa: string
  subtitleJa?: string
  headers: string[]
  rows: (string | number)[][]
  footnotesJa?: string[]
  versionNoteZh?: string
  headerGroups?: { labelJa: string; span: number }[]
}
export interface FormulaSymbol {
  symbol: string
  meaningZh: string
}
export interface FormulaGuide {
  expr: string
  symbols: FormulaSymbol[]
  noteZh?: string
}
export interface WorkedExampleStep {
  labelZh: string
  calcZh: string
  whyZh: string
}
export interface WorkedExampleVariant {
  labelZh: string
  scenarioZh: string
  dataTable?: { headers: string[]; rows: (string | number)[][] }
  hintZh: string
  steps: WorkedExampleStep[]
  answerZh: string
}
export interface ConfusionPair {
  left: string
  right: string
  diffZh: string
}
export interface LessonItem extends Topic {
  titleZh: string
  titleJa: string
  whatIsZh: string
  analogyZh: string
  whenToUseZh: string[]
  formula: FormulaGuide
  sections: { headingZh: string; bodyZh: string }[]
  workedExamples: WorkedExampleVariant[]
  confusions: ConfusionPair[]
  pitfallsZh: string[]
  readingGuideZh: string
  methodTipZh: string
  visualizer?: 'normal' | 'correlation' | 'regression' | 'advisor'
}
interface Choice {
  stemJa: string
  optionsJa: string[]
  correctIndex: number
  explanationZh: string
}
export interface QuizQuestion extends Topic, Choice {
  lessonId: string
  table?: SpssTableSpec
  hintZh: string
}
export type LabCheck =
  | ({ type: 'mcq' } & Choice)
  | {
      type: 'numeric'
      stemJa: string
      expected: number
      tolerance: number
      explanationZh: string
    }
export interface SpssLabItem extends Topic {
  lessonId: string
  titleZh: string
  titleJa: string
  csvFilename: string
  scenarioZh: string
  variables: {
    nameJa: string
    meaningZh: string
    scale: '名義' | '順序' | '尺度'
    valueLabels?: Record<string, string>
  }[]
  spssSteps: { version: '26' | '27+' | 'jamovi'; zh: string; ja: string }[]
  versionDiffNoteZh?: string
  expectedTables: SpssTableSpec[]
  checks: LabCheck[]
}
export interface GlossaryEntry extends Topic {
  category: string
  termJa: string
  reading: string
  abbr?: string
  termZh: string
  explanationZh: string
  spssLabel: string
  core: boolean
}
export interface UserProgress {
  version: 1
  completedLessonIds: string[]
  completedLabIds: string[]
  wrongQuizIds: string[]
  quizHistory: { quizId: string; selectedIndex: number; correct: boolean; timestamp: number }[]
  fsrsCards?: FsrsCardMap
}
