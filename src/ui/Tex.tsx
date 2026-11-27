import { memo } from 'react'
import katex from 'katex'

const cache = new Map<string, string>()
function render(tex: string, display = false): string {
  const key = (display ? 'D:' : 'I:') + tex
  let html = cache.get(key)
  if (html === undefined) {
    html = katex.renderToString(tex, { throwOnError: false, output: 'html', displayMode: display })
    cache.set(key, html)
  }
  return html
}

/** 数式（KaTeX） */
export const Tex = memo(function Tex({ tex, className }: { tex: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: render(tex) }} />
})

/** 文章と数式がまざった表示。数式は $...$ ではさむ */
export const Rich = memo(function Rich({ text }: { text: string }) {
  const parts = text.split('$')
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 ? <Tex key={i} tex={p} /> : p ? <span key={i}>{p}</span> : null))}
    </>
  )
})

/** 選択肢の表示（文章の選択肢は太字の文、それ以外は数式） */
export function OptionView({ o }: { o: { tex: string; text?: string } }) {
  return o.text ? <span className="text-xl font-bold">{o.text}</span> : <Tex tex={o.tex} />
}
