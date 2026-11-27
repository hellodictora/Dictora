import { useEditor, EditorContent, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading2,
  Link as LinkIcon,
  Undo2,
  Redo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { JournalNode } from "@/lib/app/phase-four";
export function JournalEditor({
  content,
  onChange,
}: {
  content: JournalNode;
  onChange: (content: JournalNode) => void;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: false,
        link: { openOnClick: false },
      }),
    ],
    content: content as JSONContent,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.getJSON() as JournalNode),
    editorProps: {
      attributes: {
        "aria-label": "Article body",
        role: "textbox",
        "aria-multiline": "true",
        class: "journal-prose min-h-64 p-4 focus:outline-none",
      },
    },
  });
  if (!editor) return <p>Loading editor…</p>;
  return (
    <div className="border border-input rounded-md">
      <div
        role="toolbar"
        aria-label="Text formatting"
        className="flex flex-wrap gap-1 border-b border-border p-2"
      >
        {[
          {
            name: "Bold",
            icon: Bold,
            active: editor.isActive("bold"),
            run: () => editor.chain().focus().toggleBold().run(),
          },
          {
            name: "Italic",
            icon: Italic,
            active: editor.isActive("italic"),
            run: () => editor.chain().focus().toggleItalic().run(),
          },
          {
            name: "Heading",
            icon: Heading2,
            active: editor.isActive("heading"),
            run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
          },
          {
            name: "Bullet list",
            icon: List,
            active: editor.isActive("bulletList"),
            run: () => editor.chain().focus().toggleBulletList().run(),
          },
          {
            name: "Numbered list",
            icon: ListOrdered,
            active: editor.isActive("orderedList"),
            run: () => editor.chain().focus().toggleOrderedList().run(),
          },
          {
            name: "Link",
            icon: LinkIcon,
            active: editor.isActive("link"),
            run: () => {
              const href = window.prompt(
                "HTTPS or /app/ link",
                editor.getAttributes("link")["href"] || "",
              );
              if (href === null) return;
              if (!href) editor.chain().focus().unsetLink().run();
              else if (/^https:\/\//.test(href) || /^\/app\//.test(href))
                editor.chain().focus().setLink({ href }).run();
            },
          },
          {
            name: "Undo",
            icon: Undo2,
            active: false,
            run: () => editor.chain().focus().undo().run(),
          },
          {
            name: "Redo",
            icon: Redo2,
            active: false,
            run: () => editor.chain().focus().redo().run(),
          },
        ].map(({ name, icon: Icon, run, active }) => (
          <Button
            key={name}
            type="button"
            size="icon"
            variant={active ? "secondary" : "ghost"}
            title={name}
            aria-label={name}
            aria-pressed={active}
            onClick={run}
          >
            <Icon className="size-4" />
          </Button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
