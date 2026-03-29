import { EventEmitter } from 'node:events';

export interface UrlStatusChangedEvent {
  userId: string;
  collectionId: string;
  urlId: string;
  status: string;
  title?: string;
  questionCount?: number;
  errorMessage?: string;
}

export interface CollectionStatusChangedEvent {
  userId: string;
  collectionId: string;
  status: string;
}

export interface NotificationCreatedEvent {
  userId: string;
  notification: {
    id: string;
    type: string;
    message: string;
    linkTo: string;
    read: boolean;
    createdAt: string;
  };
}

class AppEventBus extends EventEmitter {
  emitUrlStatusChanged(event: UrlStatusChangedEvent) {
    this.emit('url_status_changed', event);
  }

  emitCollectionStatusChanged(event: CollectionStatusChangedEvent) {
    this.emit('collection_status_changed', event);
  }

  emitNotificationCreated(event: NotificationCreatedEvent) {
    this.emit('notification_created', event);
  }

  onUrlStatusChanged(handler: (event: UrlStatusChangedEvent) => void) {
    this.on('url_status_changed', handler);
    return () => this.off('url_status_changed', handler);
  }

  onCollectionStatusChanged(handler: (event: CollectionStatusChangedEvent) => void) {
    this.on('collection_status_changed', handler);
    return () => this.off('collection_status_changed', handler);
  }

  onNotificationCreated(handler: (event: NotificationCreatedEvent) => void) {
    this.on('notification_created', handler);
    return () => this.off('notification_created', handler);
  }
}

export const eventBus = new AppEventBus();
