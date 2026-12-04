import ReactMarkdown from 'react-markdown'

/**
 * Renders a blog post written in the dashboard. react-markdown never renders
 * raw HTML, so a post cannot inject scripts or markup into the page.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-post">
      <ReactMarkdown
        components={{
          a: ({ href, children }) => {
            const external = href?.startsWith('http')
            return (
              <a
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {children}
              </a>
            )
          },
          // Images in a post come from the dashboard upload; keep them plain.
          // eslint-disable-next-line @next/next/no-img-element
          img: ({ src, alt }) => <img src={typeof src === 'string' ? src : ''} alt={alt ?? ''} loading="lazy" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
