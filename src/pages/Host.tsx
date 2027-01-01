import Shell from './Shell'
import Hosting from '../components/Hosting'
import Contact from '../components/Contact'

export default function Host() {
  return (
    <Shell>
      <Hosting />
      <Contact initialProfile="Renda com Host OS" />
    </Shell>
  )
}
