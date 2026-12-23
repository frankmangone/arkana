import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import enDictionary from "@/lib/dictionaries/en.json";

const markGuestSubscribed = vi.fn();
const mockEligibility = vi.fn();
vi.mock("@/lib/hooks/use-subscribe-modal-eligibility", () => ({
  useSubscribeModalEligibility: () => mockEligibility(),
}));

const guestMutateAsync = vi.fn();
const mockStatus = vi.fn();
vi.mock("@/lib/api/hooks/useSubscriptions", () => ({
  useSubscribeGuest: () => ({
    mutateAsync: guestMutateAsync,
    isPending: false,
  }),
  useSubscribeAuthenticated: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useSubscriptionStatus: () => mockStatus(),
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { SubscribeBanner } from "./subscribe-banner";

const { modal } = enDictionary.subscribe;

describe("SubscribeBanner", () => {
  beforeEach(() => {
    guestMutateAsync.mockReset();
    markGuestSubscribed.mockReset();
    mockEligibility.mockReturnValue({ isLoggedIn: false, markGuestSubscribed });
    mockStatus.mockReturnValue({ data: undefined });
  });

  it("subscribes a guest and asks them to check their email", async () => {
    render(<SubscribeBanner dictionary={enDictionary} />);
    await userEvent.type(
      screen.getByRole("textbox", { name: modal.emailPlaceholder }),
      "a@b.co"
    );
    await userEvent.click(
      screen.getByRole("button", { name: modal.subscribe })
    );
    expect(guestMutateAsync).toHaveBeenCalledWith("a@b.co");
    expect(markGuestSubscribed).toHaveBeenCalled();
    expect(screen.getByText(modal.checkEmailDescription)).toBeTruthy();
  });

  it("offers a logged-in reader one button, with no email field", () => {
    mockEligibility.mockReturnValue({ isLoggedIn: true, markGuestSubscribed });
    mockStatus.mockReturnValue({ data: { subscribed: false } });
    render(<SubscribeBanner dictionary={enDictionary} />);
    expect(screen.getByRole("button", { name: modal.subscribe })).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("renders nothing for a reader who is already subscribed", () => {
    mockEligibility.mockReturnValue({ isLoggedIn: true, markGuestSubscribed });
    mockStatus.mockReturnValue({ data: { subscribed: true } });
    const { container } = render(<SubscribeBanner dictionary={enDictionary} />);
    expect(container.firstChild).toBeNull();
  });
});
