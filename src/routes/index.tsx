import { createFileRoute } from '@tanstack/react-router'
import { MentosColaCatsGame } from '../components/MentosColaCatsGame'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return <MentosColaCatsGame />
}
