import { Link } from 'react-router'
import { Logo } from '@/components/ui/Logo'

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link to="/" aria-label="StudyPilot AI home" className="inline-block rounded-md">
        <Logo />
      </Link>
      <article className="prose-study mt-12 text-[1.0625rem] leading-relaxed">
        <h1 className="text-3xl font-bold tracking-[-0.03em]">Privacy in demo mode</h1>
        <p>This build runs without a server. Here is what that means for your information.</p>
        <h2>What stays on your device</h2>
        <p>Files you upload are read inside your browser. The extracted text, your notes, chats, quiz results and tasks are saved in this browser’s local storage. The original files are not kept.</p>
        <h2>What is never stored</h2>
        <p>Passwords. The sign-in form checks the length and then discards what you typed.</p>
        <h2>Voice input</h2>
        <p>If you use the microphone, your browser’s own speech service turns it into text. Some browsers send that audio to their provider to do this.</p>
        <h2>Removing your data</h2>
        <p>
          Go to <Link to="/app/settings/data">Settings, Data management</Link> to export or erase everything.
        </p>
      </article>
    </main>
  )
}
