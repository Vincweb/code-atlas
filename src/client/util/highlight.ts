export type TokenKind = 'comment' | 'string' | 'keyword' | 'number'

/** A run of text on a line, with what it is when the page colours it. */
export type Token = { text: string; kind: TokenKind | null }

/** The files coloured: JavaScript, TypeScript and JSON. Anything else is shown as it is. */
const COLOURED = /\.(?:[cm]?[jt]sx?|json)$/

/** Above this, a file is shown plain: a token is a node, and tens of thousands of them drag. */
const MAX_LINES = 4000

const KEYWORDS = [
  'as|async|await|break|case|catch|class|const|continue|default|delete|do|else|enum|export',
  'extends|false|finally|for|from|function|if|implements|import|in|instanceof|interface|let',
  'new|null|of|return|satisfies|static|super|switch|this|throw|true|try|type|typeof',
  'undefined|var|void|while|yield',
].join('|')

/** One group per kind, in the order of `KINDS`. A block comment may end with its line. */
const PARTS = new RegExp(
  [
    String.raw`(\/\/.*$|\/\*.*?(?:\*\/|$))`,
    String.raw`("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\`(?:\\.|[^\`\\])*\`)`,
    String.raw`\b(${KEYWORDS})\b`,
    String.raw`\b(\d[\d_]*(?:\.\d+)?)\b`,
  ].join('|'),
  'g',
)

const KINDS: TokenKind[] = ['comment', 'string', 'keyword', 'number']

const kindOf = (match: RegExpExecArray): TokenKind | null =>
  KINDS[match.slice(1).findIndex((group) => group !== undefined)] ?? null

/** A line of code cut into tokens; the line starts outside any comment. */
const tokensOf = (line: string): Token[] => {
  const tokens: Token[] = []
  let last = 0
  for (const match of line.matchAll(PARTS)) {
    if (match.index > last) tokens.push({ text: line.slice(last, match.index), kind: null })
    tokens.push({ text: match[0], kind: kindOf(match) })
    last = match.index + match[0].length
  }
  if (last < line.length) tokens.push({ text: line.slice(last), kind: null })
  return tokens
}

/** Whether a line leaves a block comment open for the next one. */
const leavesOpen = (tokens: Token[]) => {
  const last = tokens[tokens.length - 1]
  if (last?.kind !== 'comment' || !last.text.startsWith('/*')) return false
  return last.text.length < 4 || !last.text.endsWith('*/')
}

/**
 * A file's lines as tokens, enough to tell code from comments and strings at a glance. It reads
 * line by line and only carries block comments across lines: a template string over several
 * lines is coloured on its first one. No parser, on purpose: code-atlas ships no dependency.
 */
export const highlight = (text: string, path: string): Token[][] => {
  const lines = text.split('\n')
  if (!COLOURED.test(path) || lines.length > MAX_LINES)
    return lines.map((line) => [{ text: line, kind: null }])
  const result: Token[][] = []
  let open = false
  for (const line of lines) {
    const end = open ? line.indexOf('*/') : -2
    if (end === -1) {
      result.push([{ text: line, kind: 'comment' }])
      continue
    }
    const rest = tokensOf(line.slice(end + 2))
    result.push(open ? [{ text: line.slice(0, end + 2), kind: 'comment' }, ...rest] : rest)
    open = leavesOpen(rest)
  }
  return result
}
