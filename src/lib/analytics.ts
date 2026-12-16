/**
 * Umami event tracking utility.
 * Handles the case where the Umami script isn't loaded (dev mode).
 */

type EventMetadata = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: { track: (event: string, metadata?: EventMetadata) => void };
  }
}

export function trackEvent(event: string, metadata?: EventMetadata): void {
  if (typeof window !== "undefined" && window.umami) {
    window.umami.track(event, metadata);
  }
}

// Event names as constants for consistency
export const EVENTS = {
  COFFEE_PURCHASED: "coffee_purchased",
  COFFEE_INITIATED: "coffee_initiated",
  POST_LIKED: "post_liked",
  POST_UNLIKED: "post_unliked",
  POST_READ: "post_read",
  POST_UNREAD: "post_unread",
  POST_BOOKMARKED: "post_bookmarked",
  POST_UNBOOKMARKED: "post_unbookmarked",
  COMMENT_CREATED: "comment_created",
  WALLET_CONNECTED: "wallet_connected",
  WALLET_DISCONNECTED: "wallet_disconnected",
  QUIZ_SUBMITTED: "quiz_submitted",
  QUESTION_FLAGGED: "question_flagged",
  NOTIFICATION_MARKED_READ: "notification_marked_read",
  SUBSCRIBE_GUEST_SUBMITTED: "subscribe_guest_submitted",
  SUBSCRIBE_AUTHENTICATED: "subscribe_authenticated",
  SUBSCRIPTION_CONFIRMED: "subscription_confirmed",
  SUBSCRIPTION_UNSUBSCRIBED: "subscription_unsubscribed",
  UNSUBSCRIBE_AUTHENTICATED: "unsubscribe_authenticated",
  LIST_STARTED: "list_started",
  LIST_COMPLETED: "list_completed",
} as const;
