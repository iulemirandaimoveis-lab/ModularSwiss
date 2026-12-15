import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import PortalApp from './PortalApp'
import PinGate from './PinGate'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PinGate>
      <PortalApp />
    </PinGate>
  </StrictMode>,
)
