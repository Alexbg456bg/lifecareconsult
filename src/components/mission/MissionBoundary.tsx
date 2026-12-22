import { Component, type ReactNode } from 'react'

/** Ако 3D сцената гръмне (стар драйвер, липсващ файл), страницата продължава със статичните кадри. */
export class MissionBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFail()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
