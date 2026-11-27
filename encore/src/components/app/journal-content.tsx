import type { ReactNode } from "react";
import type { JournalNode } from "@/lib/app/phase-four";
export function JournalContent({ node }: { node: JournalNode }) {
  const children = node.content?.map((child, i) => <JournalContent key={i} node={child} />);
  if (node.type === "text") {
    let text: ReactNode = node.text || "";
    for (const mark of node.marks || []) {
      if (mark.type === "bold") text = <strong>{text}</strong>;
      if (mark.type === "italic") text = <em>{text}</em>;
      if (mark.type === "strike") text = <s>{text}</s>;
      if (mark.type === "code") text = <code>{text}</code>;
      if (
        mark.type === "link" &&
        mark.attrs?.href &&
        (/^https:\/\//.test(mark.attrs.href) || /^\/app\//.test(mark.attrs.href))
      )
        text = (
          <a className="underline" href={mark.attrs.href} rel="noopener noreferrer">
            {text}
          </a>
        );
    }
    return <>{text}</>;
  }
  switch (node.type) {
    case "heading":
      return node.attrs?.level === 3 ? <h3>{children}</h3> : <h2>{children}</h2>;
    case "bulletList":
      return <ul>{children}</ul>;
    case "orderedList":
      return <ol>{children}</ol>;
    case "listItem":
      return <li>{children}</li>;
    case "blockquote":
      return <blockquote>{children}</blockquote>;
    case "hardBreak":
      return <br />;
    case "horizontalRule":
      return <hr />;
    case "paragraph":
      return <p>{children}</p>;
    default:
      return <>{children}</>;
  }
}
