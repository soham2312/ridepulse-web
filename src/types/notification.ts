export type NotificationType =
  | "TRIP_UPDATED"
  | "TRIP_CANCELLED"
  | "CALLBACK_REQUESTED"
  | "RIDER_JOINED"
  | "RIDER_LEFT"
  | "FRIEND_REQUEST_RECEIVED"
  | "FRIEND_REQUEST_ACCEPTED"
  | "TRIP_INVITE"
  | "TRIP_STARTED"
  | "TRIP_COMPLETED";

export type NotificationAgreementStatus =
  | "NONE"
  | "PENDING"
  | "AGREED"
  | "CALLBACK_REQUESTED";

export interface FieldChange {
  field: string;
  label: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface CallbackRequestItem {
  notificationId: number;
  riderId: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  callbackPhone: string | null;
  callbackNote: string | null;
  respondedAt: string | null;
}

export interface RideChangeSummary {
  changeEventId: number;
  changeType: "TRIP_UPDATED" | "TRIP_CANCELLED" | string;
  actorUsername: string;
  hostNote: string | null;
  changes: FieldChange[];
  createdAt: string;
  totalNotified: number;
  agreedCount: number;
  callbackRequestedCount: number;
  pendingCount: number;
  myNotificationId: number | null;
  myAgreementStatus: NotificationAgreementStatus | string | null;
  callbackRequests: CallbackRequestItem[];
}

export interface NotificationItem {
  id: number;
  recipientRiderId: number;
  rideId: number | null;
  rideTitle: string | null;
  changeEventId: number | null;
  type: NotificationType | string;
  actorRiderId: number;
  actorUsername: string;
  actorDisplayName: string | null;
  title: string;
  message: string;
  hostNote: string | null;
  hostPhone: string | null;
  changes: FieldChange[];
  agreementStatus: NotificationAgreementStatus | string;
  callbackPhone: string | null;
  callbackNote: string | null;
  isRead: boolean;
  createdAt: string;
  respondedAt: string | null;
}

export interface NotificationFeedResponse {
  unreadCount: number;
  pendingActionCount: number;
  notifications: NotificationItem[];
}

export interface RespondNotificationPayload {
  notificationId: number;
  rideId: number;
  action: "AGREE" | "REQUEST_CALLBACK";
  callbackPhone?: string | null;
  callbackNote?: string | null;
}
