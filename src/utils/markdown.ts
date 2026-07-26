export interface Segment {
  text: string
  bold: boolean
  italic: boolean
}

/** A word is one or more segments — `**thanks**,` is bold + plain, one word. */
export type Word = Segment[]

/** Split inline markdown into runs, tracking `**bold**` and `*italic*`. */
function runs(text: string): Segment[] {
  const out: Segment[] = []
  let bold = false
  let italic = false
  let buf = ''

  const flush = () => {
    if (buf) out.push({ text: buf, bold, italic })
    buf = ''
  }

  for (let i = 0; i < text.length; i++) {
    if (text.startsWith('**', i)) {
      flush()
      bold = !bold
      i++
      continue
    }
    if (text[i] === '*') {
      flush()
      italic = !italic
      continue
    }
    buf += text[i]
  }
  flush()
  return out
}

/**
 * Markdown into paragraphs of individual words, so each word can be animated on
 * its own. Words break on whitespace only — trailing punctuation stays glued to
 * the word it belongs to even when the markdown marker falls between them.
 * Text stays text: no v-html, nothing to escape.
 * ponytail: blank-line paragraphs, bold, italic. That's the whole grammar a
 * letter needs; reach for `marked` if that ever stops being true.
 */
export function toWords(md: string): Word[][] {
  return md
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const words: Word[] = []
      let current: Word = []

      for (const run of runs(block.replace(/\s*\n\s*/g, ' '))) {
        for (const piece of run.text.split(/(\s+)/)) {
          if (!piece) continue
          if (/^\s+$/.test(piece)) {
            if (current.length) words.push(current)
            current = []
            continue
          }
          current.push({ text: piece, bold: run.bold, italic: run.italic })
        }
      }
      if (current.length) words.push(current)
      return words
    })
}
