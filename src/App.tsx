import { FluidBackground } from './components/FluidBackground'
import './App.css'

function App() {
  return (
    <div className="page">
      <FluidBackground
        style={{ position: 'fixed', inset: 0, overflow: 'hidden' }}
      />
    </div>
  )
}

export default App
