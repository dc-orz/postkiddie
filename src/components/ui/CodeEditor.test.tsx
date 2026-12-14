import { render } from "@testing-library/react";
import { expect, it } from "vitest";

import { CodeEditor } from "./CodeEditor";

it("打包版中 CodeMirror 的动态样式复用 Tauri 注入的样式 nonce", () => {
  const initialStyle = document.createElement("style");
  initialStyle.nonce = "tauri-style-nonce";
  document.head.append(initialStyle);

  try {
    render(<CodeEditor language="json" value='{"mimeType":"image/png"}' />);

    // jsdom 不执行 CSP，直接检查包含编辑器布局规则的样式表。
    const editorStyle = Array.from(document.head.querySelectorAll("style")).find((style) =>
      style.textContent.includes(".cm-scroller"),
    );
    expect(editorStyle?.nonce).toBe(initialStyle.nonce);
  } finally {
    initialStyle.remove();
  }
});
