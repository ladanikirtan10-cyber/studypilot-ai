import 'katex/dist/katex.min.css'
import { memo } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { cn } from '@/lib/cn'
import { CopyButton } from './CopyButton'

/** Raw HTML and images are never rendered: model or file text must not run code or load remote trackers. */
export const Markdown = memo(function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn('prose-study', className)}>
      <ReactMarkdown
        disallowedElements={['img']}
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }], [rehypeHighlight, { detect: false }]]}
        components={{
          a: ({ children: c, href }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {c}
            </a>
          ),
          pre: ({ children: c, node }) => {
            const code = node?.children[0]
            const text = code && 'children' in code ? flat(code) : ''
            return (
              <div className="group/code relative">
                <pre tabIndex={0}>{c}</pre>
                <CopyButton text={text} label="Copy code" className="absolute top-2 right-2 bg-white/90 opacity-0 transition group-focus-within/code:opacity-100 group-hover/code:opacity-100" />
              </div>
            )
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
})

interface TextNode {
  value?: string
  children?: unknown[]
}
const flat = (n: unknown): string => {
  const t = n as TextNode
  return t.value ?? t.children?.map(flat).join('') ?? ''
}
