import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

// Global styles load once here, so they apply to every page
import './styles/variables.css'
import './styles/global.css'
import './styles.css'
import './styles/zip-design.css'

import App from './App.jsx'

class AppErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('App render failed:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <main className="container stack" role="alert" style={{ paddingBlock: '4rem' }}>
          <h1>We couldn’t load this page</h1>
          <p>{this.state.error.message || 'An unexpected display error occurred.'}</p>
          <button className="btn" type="button" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </main>
      )
    }
    return this.props.children
  }
}

// Mounts the app into <div id="root"> from index.html.
// BrowserRouter enables page navigation (needed by NavLink and Link).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppErrorBoundary>
  </StrictMode>,
)
