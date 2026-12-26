import "katex/dist/katex.min.css";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

// Exam text is imported from papers and AI output, so everything but plain formatting is stripped.
const schema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []).filter((t) => t !== "input"), "u"],
  attributes: {
    ...defaultSchema.attributes,
    code: [["className", /^language-./, "math-inline", "math-display"] as [string, ...(string | RegExp)[]]],
  },
};

/** Only treat single dollars as maths when there is LaTeX, so prices stay as they are. */
const hasLatex = (s: string) => s.includes("\\") || s.includes("$$");

const normalise = (s: string) =>
  s
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `$$${m}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m}$`)
    // An equation alone on its line stands on its own; the parser wants its fences on separate lines.
    .replace(/^[ \t]*\$\$([^$]+)\$\$[ \t]*$/gm, (_, m) => `\n$$\n${m.trim()}\n$$\n`);

/** Stops an answer such as "12." or "- 5" from turning into a list. */
const escapeBlocks = (s: string) => s.replace(/^(\s*\d+)([.)])(?=\s|$)/, "$1\\$2").replace(/^(\s*)([-+*#>])(?=\s|$)/, "$1\\$2");

export default function RichTextContent({ text, inline }: { text: string; inline?: boolean }) {
  const latex = hasLatex(text);
  const source = latex ? normalise(text) : text;
  return (
    <Markdown
      remarkPlugins={[remarkGfm, [remarkMath, { singleDollarTextMath: latex }]]}
      rehypePlugins={[rehypeRaw, [rehypeSanitize, schema], [rehypeKatex, { throwOnError: false }]]}
      components={{
        a: (props) => <a href={props.href} target="_blank" rel="noreferrer">{props.children}</a>,
        ...(inline ? { p: (props) => <>{props.children}</> } : {}),
      }}
    >
      {inline ? escapeBlocks(source) : source}
    </Markdown>
  );
}
