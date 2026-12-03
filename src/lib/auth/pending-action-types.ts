export const PendingActionType = {
  Like: "like",
  MarkAsRead: "mark_as_read",
  Bookmark: "bookmark",
} as const;

export type PendingActionType =
  (typeof PendingActionType)[keyof typeof PendingActionType];

export type PendingActionPayloadMap = {
  [PendingActionType.Like]: { path: string };
  [PendingActionType.MarkAsRead]: { path: string };
  [PendingActionType.Bookmark]: { path: string };
};

export type PendingAction<T extends PendingActionType = PendingActionType> = {
  type: T;
  payload: PendingActionPayloadMap[T];
};

/** Toast text for the actions replayed after login, already translated. */
export type PendingActionMessages = {
  bookmarked: string;
  actionFailed: string;
};

export type PendingIntent<T extends PendingActionType = PendingActionType> = {
  returnTo: string;
  action?: PendingAction<T>;
  createdAt: number;
};
