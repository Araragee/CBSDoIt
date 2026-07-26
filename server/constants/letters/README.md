# Letters

One file per recipient, named `<slug>.md` where `<slug>` matches
`recipients.ts`.

Split the message into parts with a line containing only `---`. Each part
becomes one scroll slide. Three parts is the intended shape.

Markdown supported: blank-line paragraphs, `**bold**`, `*italic*`.

```md
First part of the message.

Still the first part, second paragraph.

---

Second part.

---

Third part.
```

These files are read by the server and only ever sent to whoever types the
matching code. They are never part of the client bundle.
