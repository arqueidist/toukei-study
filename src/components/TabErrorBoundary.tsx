import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  resetKey: string
  onReset: () => void
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class TabErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* Keep UI recoverable without leaking stack traces to users. */
  }

  componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <article className="error-fallback" role="alert">
          <h1>页面加载出现异常</h1>
          <p>当前模块未能正常渲染，学习进度仍保存在本地浏览器中。</p>
          <div className="row">
            <button
              type="button"
              className="primary"
              onClick={() => {
                this.setState({ hasError: false })
                this.props.onReset()
              }}
            >
              返回学习路径
            </button>
          </div>
        </article>
      )
    }
    return this.props.children
  }
}
