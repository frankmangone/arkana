import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, act } from "@testing-library/react";

vi.mock("next/navigation", () => ({ useParams: () => ({ lang: "en" }) }));
vi.mock("@/lib/hooks/use-dictionary", () => ({ useDictionary: () => null }));

const mockUseAuth = vi.fn();
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockMutate = vi.fn();
const mockUsePostInfo = vi.fn();
vi.mock("@/lib/api/hooks/usePosts", () => ({
  usePostInfo: () => mockUsePostInfo(),
  useToggleRead: () => ({ mutate: mockMutate }),
}));

import { ReadTracker } from "./read-tracker";
import { readGuestReads } from "@/lib/reads/guest-reads";

let trigger: (isIntersecting: boolean) => void = () => {};

class FakeObserver {
  constructor(callback: IntersectionObserverCallback) {
    trigger = (isIntersecting) =>
      callback(
        [{ isIntersecting } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver
      );
  }
  observe() {}
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
}

describe("ReadTracker", () => {
  beforeEach(() => {
    localStorage.clear();
    mockMutate.mockReset();
    mockUsePostInfo.mockReturnValue({ data: undefined });
    vi.stubGlobal("IntersectionObserver", FakeObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("records the read in this browser when a guest reaches the end", () => {
    mockUseAuth.mockReturnValue({ user: null });
    render(<ReadTracker path="blog/my-post" />);
    act(() => trigger(true));
    expect(readGuestReads().map((r) => r.path)).toEqual(["blog/my-post"]);
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it("records nothing before the end is reached", () => {
    mockUseAuth.mockReturnValue({ user: null });
    render(<ReadTracker path="blog/my-post" />);
    act(() => trigger(false));
    expect(readGuestReads()).toEqual([]);
  });

  it("marks the read on the account, not this browser, for a signed-in user", () => {
    mockUseAuth.mockReturnValue({ user: { id: 7 } });
    mockUsePostInfo.mockReturnValue({ data: { read: false } });
    render(<ReadTracker path="blog/my-post" />);
    act(() => trigger(true));
    expect(mockMutate).toHaveBeenCalledWith({ path: "blog/my-post", read: false });
    expect(readGuestReads()).toEqual([]);
  });

  it("names what was learned only once the end is reached", () => {
    vi.stubEnv("NEXT_PUBLIC_CONCEPTS_LEARNED", "true");
    localStorage.setItem("arkana_concept_map", "{}");
    mockUseAuth.mockReturnValue({ user: null });
    const { queryByText, getByRole } = render(
      <ReadTracker
        path="blog/my-post"
        teaches={[{ slug: "groups", title: "Groups" }]}
      />
    );
    expect(queryByText("You learned")).toBeNull();
    act(() => trigger(true));
    expect(getByRole("link", { name: "Groups" })).toBeTruthy();
    vi.unstubAllEnvs();
  });
});
