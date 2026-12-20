import { act, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import App from "../App.jsx";
import { registerAppOptions } from "../appOptions.js";
import { renderNotFoundPage } from "../server.jsx";

vi.mock("virtual:mdx-docs/404", () => ({
  default: () => <p>Nowhere to be found</p>,
  frontmatter: { sidebar: false, toolbar: false, footer: false },
}));

const options = {
  site: { name: "Fixture" },
  pages: [{ name: "Home", route: "/", component: () => <p>Home page</p> }],
};

describe("a custom 404 that disables the layout", () => {
  let root;

  beforeEach(() => {
    // jsdom doesn't implement scrolling, which the app does on route changes.
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    act(() => root?.unmount());
    document.body.innerHTML = "";
    window.history.pushState({}, "", "/");
  });

  it("hydrates its 404.html at an unknown URL without a mismatch", async () => {
    registerAppOptions(options);
    const container = document.createElement("div");
    container.innerHTML = await renderNotFoundPage();
    document.body.appendChild(container);
    window.history.pushState({}, "", "/missing-page");

    expect(container.textContent).toContain("Nowhere to be found");
    expect(container.querySelector("header, footer, nav")).toBeNull();

    const onRecoverableError = vi.fn();
    await act(async () => {
      root = hydrateRoot(
        container,
        <StrictMode>
          <App {...options} routerProps={{ basename: "/" }} />
        </StrictMode>,
        { onRecoverableError }
      );
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Nowhere to be found");
    expect(container.querySelector("header, footer, nav")).toBeNull();
  });
});
