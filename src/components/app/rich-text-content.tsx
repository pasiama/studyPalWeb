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

type Node = { type: string; value?: string; tagName?: string; properties?: Record<string, unknown>; children?: Node[] };
const element = (properties: Record<string, unknown>, children: Node[]): Node => ({ type: "element", tagName: "span", properties, children });
const plainDigits = (s: string) => s.normalize("NFKD");

/** Lessons write fractions in small characters (²⁄₃), or in braces when they have letters ({3x²⁄4y}). A column vector is {3¦4}. This draws them one number above the other, at a size that is easy to read. */
function stackFractions(node: Node) {
  node.children = node.children?.flatMap((child) => {
    if (child.type !== "text") {
      stackFractions(child);
      return [child];
    }
    return (child.value ?? "").split(/(\{[^{}⁄¦]+[⁄¦][^{}⁄¦]+\}|[⁰¹²³⁴-⁹]+⁄[₀-₉]+)/).filter(Boolean).map((part): Node => {
      if (!/[⁄¦]/.test(part)) return { type: "text", value: part };
      if (part.includes("¦")) {
        const [across, up] = part.slice(1, -1).split("¦");
        return element({ role: "math", ariaLabel: `column vector ${across}, ${up}`, className: "mx-0.5 inline-flex flex-col items-center rounded-[50%/12%] border-x-[1.5px] border-current px-1.5 align-middle text-[0.85em] leading-[1.2] tabular-nums" }, [across, up].map((n) => element({}, [{ type: "text", value: n }])));
      }
      const [top, bottom] = part[0] === "{" ? part.slice(1, -1).split("⁄") : part.split("⁄").map(plainDigits);
      return element({ role: "math", ariaLabel: `${top}/${bottom}`, className: "mx-0.5 inline-flex flex-col items-center align-middle text-[0.85em] leading-[1.15] tabular-nums" }, [
        element({ className: "border-b-[1.5px] border-current px-0.5" }, [{ type: "text", value: top }]),
        element({ className: "px-0.5" }, [{ type: "text", value: bottom }]),
      ]);
    });
  });
}
const rehypeFractions = () => stackFractions;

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
      rehypePlugins={[rehypeRaw, [rehypeSanitize, schema], [rehypeKatex, { throwOnError: false }], rehypeFractions]}
      components={{
        a: (props) => <a href={props.href} target="_blank" rel="noreferrer">{props.children}</a>,
        ...(inline ? { p: (props) => <>{props.children}</> } : {}),
      }}
    >
      {inline ? escapeBlocks(source) : source}
    </Markdown>
  );
}
