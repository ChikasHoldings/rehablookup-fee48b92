import { act, render } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouteChangeTracker } from "../RouteChangeTracker";

const SHELL_TITLE = "Find Drug & Alcohol Rehab Centers Near You | RehabLookup";

function setHead(title: string, canonical?: string) {
  document.title = title;
  document.querySelectorAll('link[rel="canonical"]').forEach((l) => l.remove());
  if (canonical) {
    const l = document.createElement("link");
    l.rel = "canonical";
    l.href = canonical;
    document.head.appendChild(l);
  }
}

let navigate: (to: string) => void = () => {};
function Nav() {
  navigate = useNavigate();
  return null;
}

const pageViews = () =>
  (window.gtag as unknown as ReturnType<typeof vi.fn>).mock.calls.filter((c) => c[0] === "event" && c[1] === "page_view").map((c) => c[2]);

// Lets MutationObserver callbacks and the frame after them run.
const flush = async (ms = 50) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};

describe("RouteChangeTracker", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"] });
    (window as unknown as { gtag: unknown }).gtag = vi.fn();
    setHead(SHELL_TITLE);
  });
  afterEach(() => {
    vi.useRealTimers();
    setHead("");
  });

  it("waits for the landing page's own title instead of sending the shell title", async () => {
    render(
      <MemoryRouter initialEntries={["/rehab-centers/texas/houston"]}>
        <RouteChangeTracker />
      </MemoryRouter>,
    );
    await flush();
    expect(pageViews()).toHaveLength(0);

    // The lazy page chunk arrives and its <SEO /> writes the head.
    setHead("Drug & Alcohol Rehab Centers in Houston, TX | RehabLookup", "https://rehablookup.com/rehab-centers/texas/houston");
    await flush();

    expect(pageViews()).toEqual([
      expect.objectContaining({
        page_title: "Drug & Alcohol Rehab Centers in Houston, TX | RehabLookup",
        page_location: "https://rehablookup.com/rehab-centers/texas/houston",
        page_path: "/rehab-centers/texas/houston",
      }),
    ]);
    // Exactly one, even after later head changes and the cap.
    setHead("Something else");
    await flush(4000);
    expect(pageViews()).toHaveLength(1);
  });

  it("sends the homepage at once: its title is the shell title and its canonical matches", async () => {
    setHead(SHELL_TITLE, "https://rehablookup.com/");
    render(
      <MemoryRouter initialEntries={["/"]}>
        <RouteChangeTracker />
      </MemoryRouter>,
    );
    await flush();
    expect(pageViews()).toEqual([expect.objectContaining({ page_title: SHELL_TITLE, page_path: "/" })]);
  });

  it("still sends after the cap when the head never changes", async () => {
    render(
      <MemoryRouter initialEntries={["/some/page"]}>
        <RouteChangeTracker />
      </MemoryRouter>,
    );
    await flush(2900);
    expect(pageViews()).toHaveLength(0);
    await flush(200);
    expect(pageViews()).toHaveLength(1);
  });

  it("sends one page_view per client navigation with the new page's title", async () => {
    setHead("Home | RehabLookup", "https://rehablookup.com/");
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Nav />
        <RouteChangeTracker />
      </MemoryRouter>,
    );
    await flush();
    act(() => navigate("/rehab-centers/texas"));
    await flush();
    expect(pageViews()).toHaveLength(1); // still the old head
    setHead("Rehab Centers in Texas | RehabLookup", "https://rehablookup.com/rehab-centers/texas");
    await flush();
    expect(pageViews().map((v) => v.page_title)).toEqual(["Home | RehabLookup", "Rehab Centers in Texas | RehabLookup"]);
  });
});
