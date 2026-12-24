import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ArticleShareBar } from "./ArticleShareBar";

afterEach(() => vi.unstubAllGlobals());

it.each([
  [/share on x/i, "url"],
  [/share on facebook/i, "u"],
  [/share on linkedin/i, "url"],
])("%s shares the article's own address", (name, param) => {
  const openWindow = vi.fn();
  vi.stubGlobal("open", openWindow);
  render(<ArticleShareBar title="Signs of relapse" url="https://rehablookup.com/resources/signs-of-relapse" />);
  fireEvent.click(screen.getByRole("button", { name }));
  expect(new URL(openWindow.mock.calls[0][0]).searchParams.get(param)).toBe("https://rehablookup.com/resources/signs-of-relapse");
});
