import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";

type TreeNode = {
  type?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: TreeNode[];
};

const ALLOWED_TAGS = new Set([
  "a", "b", "blockquote", "br", "center", "code", "dd", "del", "details",
  "div", "dl", "dt", "em", "figcaption", "figure", "h1", "h2", "h3", "h4",
  "h5", "h6", "hr", "i", "img", "kbd", "li", "ol", "p", "pre", "s", "span",
  "strong", "sub", "summary", "sup", "table", "tbody", "td", "tfoot", "th",
  "thead", "tr", "ul",
]);

const SAFE_PROPS = new Set([
  "align", "alt", "className", "colSpan", "height", "href", "id", "rel",
  "rowSpan", "src", "start", "target", "title", "type", "width",
]);

const URL_PROPS = new Set(["href", "src"]);

function safeUrl(value: string, baseUrl?: string): string | undefined {
  if (/^\s*javascript:/i.test(value)) return undefined;
  if (/^\s*data:/i.test(value) && !/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(value)) {
    return undefined;
  }
  if (!baseUrl || /^(https?:|mailto:|#)/i.test(value)) return value;
  return `${baseUrl}${value.replace(/^\.?\//, "")}`;
}

function sanitizeProperties(node: TreeNode, baseUrl?: string) {
  if (!node.properties) return;

  for (const key of Object.keys(node.properties)) {
    if (!SAFE_PROPS.has(key)) {
      delete node.properties[key];
      continue;
    }
    if (!URL_PROPS.has(key)) continue;

    const value = node.properties[key];
    if (typeof value === "string") {
      const safe = safeUrl(value, baseUrl);
      if (safe) node.properties[key] = safe;
      else delete node.properties[key];
    } else if (Array.isArray(value)) {
      const values = value
        .filter((item): item is string => typeof item === "string")
        .map((item) => safeUrl(item, baseUrl))
        .filter((item): item is string => Boolean(item));
      if (values.length) node.properties[key] = values;
      else delete node.properties[key];
    } else {
      delete node.properties[key];
    }
  }

  if (node.tagName === "a") {
    node.properties.target = "_blank";
    node.properties.rel = "noreferrer";
  }
}

function sanitizeTree(node: TreeNode, baseUrl?: string) {
  if (!Array.isArray(node.children)) return;

  node.children = node.children.filter((child) => {
    if (child.type === "element") {
      const tag = child.tagName?.toLowerCase() ?? "";
      if (!ALLOWED_TAGS.has(tag)) return false;
      sanitizeProperties(child, baseUrl);
    }
    return true;
  });

  for (const child of node.children) sanitizeTree(child, baseUrl);
}

function rehypeSafeReadme(baseUrl?: string) {
  return (tree: TreeNode) => sanitizeTree(tree, baseUrl);
}

export function Markdown({
  content,
  baseUrl,
}: {
  content: string;
  baseUrl?: string;
}) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, () => rehypeSafeReadme(baseUrl)]}
        components={{
          a: ({ children, href, title }) => (
            <a href={href} title={title} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
