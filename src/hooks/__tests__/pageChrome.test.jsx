import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { beforeEach, describe, it, expect, vi } from "vitest";

import { DocsProvider } from "../../context/DocsProvider";

import { usePageMaxWidth, DEFAULT_CONTENT_MAX_WIDTH } from "../usePageMaxWidth";
import { useShowFooter } from "../useShowFooter";
import { useShowSidebar } from "../useShowSidebar";
import { useShowToolbar } from "../useShowToolbar";

// Stands in for the site's pages/404.mdx. Each test sets its frontmatter.
const custom404 = vi.hoisted(() => ({ frontmatter: undefined }));

vi.mock("virtual:mdx-docs/404", () => ({
  default: () => null,
  get frontmatter() {
    return custom404.frontmatter;
  },
}));

beforeEach(() => {
  custom404.frontmatter = undefined;
});

// Mimics the React.lazy payload shape that useCurrentFrontmatter reads from.
const lazyWithFrontmatter = (frontmatter) => ({
  _payload: { _result: { default: () => null, frontmatter } },
  _init: () => {},
});

const createWrapper = (frontmatter, initialPath = "/") => {
  const pages = [
    { name: "Home", route: "/", component: lazyWithFrontmatter(frontmatter) },
  ];
  const site = { name: "Test Site" };
  return ({ children }) => (
    <DocsProvider pages={pages} site={site}>
      <MemoryRouter initialEntries={[initialPath]}>{children}</MemoryRouter>
    </DocsProvider>
  );
};

const usePageLayout = () => ({
  sidebar: useShowSidebar(),
  toolbar: useShowToolbar(),
  footer: useShowFooter(),
  maxWidth: usePageMaxWidth(),
});

const defaultLayout = {
  sidebar: true,
  toolbar: true,
  footer: true,
  maxWidth: DEFAULT_CONTENT_MAX_WIDTH,
};

const layoutDisabled = { sidebar: false, toolbar: false, footer: false };

describe("useShowToolbar", () => {
  it("returns true by default", () => {
    const { result } = renderHook(() => useShowToolbar(), {
      wrapper: createWrapper({}),
    });

    expect(result.current).toBe(true);
  });

  it("returns false when toolbar is false", () => {
    const { result } = renderHook(() => useShowToolbar(), {
      wrapper: createWrapper({ toolbar: false }),
    });

    expect(result.current).toBe(false);
  });
});

describe("useShowFooter", () => {
  it("returns true by default", () => {
    const { result } = renderHook(() => useShowFooter(), {
      wrapper: createWrapper({}),
    });

    expect(result.current).toBe(true);
  });

  it("returns false when footer is false", () => {
    const { result } = renderHook(() => useShowFooter(), {
      wrapper: createWrapper({ footer: false }),
    });

    expect(result.current).toBe(false);
  });
});

describe("page layout on an unknown route with a custom 404", () => {
  it("hides the sidebar, toolbar and footer when the 404 disables them", () => {
    custom404.frontmatter = layoutDisabled;

    const { result } = renderHook(usePageLayout, {
      wrapper: createWrapper({}, "/missing-page"),
    });

    expect(result.current).toEqual({
      ...layoutDisabled,
      maxWidth: DEFAULT_CONTENT_MAX_WIDTH,
    });
  });

  it('fills the content width when the 404 sets maxWidth to false', () => {
    custom404.frontmatter = { maxWidth: false };

    const { result } = renderHook(usePageLayout, {
      wrapper: createWrapper({}, "/missing-page"),
    });

    expect(result.current.maxWidth).toBe("100%");
  });

  it("caps the content width at the 404's numeric maxWidth", () => {
    custom404.frontmatter = { maxWidth: 1200 };

    const { result } = renderHook(usePageLayout, {
      wrapper: createWrapper({}, "/missing-page"),
    });

    expect(result.current.maxWidth).toBe(1200);
  });

  it("keeps the default layout when the 404 has no frontmatter", () => {
    const { result } = renderHook(usePageLayout, {
      wrapper: createWrapper({}, "/missing-page"),
    });

    expect(result.current).toEqual(defaultLayout);
  });

  it("keeps the defaults for keys the 404 leaves out", () => {
    custom404.frontmatter = { toolbar: false };

    const { result } = renderHook(usePageLayout, {
      wrapper: createWrapper({}, "/missing-page"),
    });

    expect(result.current).toEqual({ ...defaultLayout, toolbar: false });
  });

  it("only treats false as disabling a layout element", () => {
    custom404.frontmatter = { sidebar: "false", toolbar: 0, footer: null };

    const { result } = renderHook(usePageLayout, {
      wrapper: createWrapper({}, "/missing-page"),
    });

    expect(result.current).toEqual(defaultLayout);
  });
});

describe("page layout on registered pages with a custom 404", () => {
  it("uses the page's own frontmatter, not the 404's", () => {
    custom404.frontmatter = { ...layoutDisabled, maxWidth: false };

    const { result } = renderHook(usePageLayout, {
      wrapper: createWrapper({ maxWidth: 1200 }),
    });

    expect(result.current).toEqual({ ...defaultLayout, maxWidth: 1200 });
  });

  it("keeps the default layout for a page without frontmatter", () => {
    custom404.frontmatter = { ...layoutDisabled, maxWidth: false };
    const pages = [{ name: "Home", route: "/", component: () => null }];

    const { result } = renderHook(usePageLayout, {
      wrapper: ({ children }) => (
        <DocsProvider pages={pages} site={{ name: "Test Site" }}>
          <MemoryRouter initialEntries={["/"]}>{children}</MemoryRouter>
        </DocsProvider>
      ),
    });

    expect(result.current).toEqual(defaultLayout);
  });

  it("switches layout when navigating to an unknown route and back", () => {
    custom404.frontmatter = { ...layoutDisabled, maxWidth: false };

    const { result } = renderHook(
      () => ({ layout: usePageLayout(), navigate: useNavigate() }),
      { wrapper: createWrapper({ maxWidth: 1200 }) }
    );
    const registeredLayout = { ...defaultLayout, maxWidth: 1200 };

    expect(result.current.layout).toEqual(registeredLayout);

    act(() => result.current.navigate("/missing-page"));
    expect(result.current.layout).toEqual({
      ...layoutDisabled,
      maxWidth: "100%",
    });

    act(() => result.current.navigate("/"));
    expect(result.current.layout).toEqual(registeredLayout);
  });
});
