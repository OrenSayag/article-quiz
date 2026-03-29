export interface Notification {
  id: string;
  type: string;
  message: string;
  linkTo: string;
  read: boolean;
  createdAt: string;
}

export interface ListNotificationsResponse {
  notifications: Notification[];
  unreadCount: number;
}
