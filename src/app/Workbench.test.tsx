import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useGit } from "@/stores/git";
import { useLayout } from "@/stores/layout";
import { useRequest } from "@/stores/request";
import { Workbench } from "./Workbench";

// Keep the real request editor, sidebar, Git panel, and global key listener.
// Native window, terminal, and response rendering are unrelated to keyboard routing.
vi.mock("@/components/layout/TitleBar", () => ({ TitleBar: () => null }));
vi.mock("@/components/layout/StatusBar", () => ({ StatusBar: () => null }));
vi.mock("@/components/terminal/TerminalPanel", () => ({ TerminalPanel: () => null }));
vi.mock("@/components/response/ResponsePane", () => ({ ResponsePane: () => null }));

describe("Workbench keyboard shortcuts", () => {
  const commit = vi.fn<(message: string) => Promise<void>>().mockResolvedValue(undefined);
  const send = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const save = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    useLayout.setState({ gitPanelOpen: true, terminalOpen: false });
    useGit.setState({
      status: {
        branch: "main",
        upstream: null,
        ahead: 0,
        behind: 0,
        entries: [{ path: "request.yaml", state: "modified", staged: true }],
        hasConflicts: false,
      },
      busy: false,
      commit,
    });
    const draft = { name: "Example", method: "POST" as const, url: "https://example.invalid" };
    useRequest.setState({ id: "request.yaml", draft, saved: draft, send, save });
  });

  afterEach(() => {
    cleanup();
    useGit.setState(useGit.getInitialState());
    useRequest.setState(useRequest.getInitialState());
    useLayout.setState(useLayout.getInitialState());
    vi.unstubAllGlobals();
  });

  it.each(["metaKey", "ctrlKey"] as const)(
    "%s+Enter in the commit field commits but never sends",
    async (modifier) => {
      render(<Workbench />);
      const field = screen.getByRole("textbox", { name: "提交信息" });
      field.focus();
      fireEvent.change(field, { target: { value: "fix: shortcut" } });
      await act(async () => {
        fireEvent.keyDown(field, { key: "Enter", [modifier]: true });
      });
      expect(commit).toHaveBeenCalledExactlyOnceWith("fix: shortcut");
      expect(send).not.toHaveBeenCalled();
      expect((field as HTMLTextAreaElement).value).toBe("");
    },
  );

  it.each(["metaKey", "ctrlKey"] as const)(
    "%s+Enter with an empty commit message performs neither action",
    (modifier) => {
      render(<Workbench />);
      const field = screen.getByRole("textbox", { name: "提交信息" });
      field.focus();
      fireEvent.keyDown(field, { key: "Enter", [modifier]: true });
      expect(commit).not.toHaveBeenCalled();
      expect(send).not.toHaveBeenCalled();
    },
  );

  it.each(["metaKey", "ctrlKey"] as const)(
    "%s+Enter and save remain available in the request editor",
    (modifier) => {
      render(<Workbench />);
      const field = screen.getByRole("textbox", { name: "请求名称" });
      field.focus();
      fireEvent.keyDown(field, { key: "Enter", [modifier]: true });
      fireEvent.keyDown(field, { key: "s", [modifier]: true });
      expect(send).toHaveBeenCalledTimes(1);
      expect(save).toHaveBeenCalledTimes(1);
      expect(commit).not.toHaveBeenCalled();
    },
  );
});
