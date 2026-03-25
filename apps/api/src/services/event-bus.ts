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

class AppEventBus extends EventEmitter {
  emitUrlStatusChanged(event: UrlStatusChangedEvent) {
    this.emit('url_status_changed', event);
  }

  emitCollectionStatusChanged(event: CollectionStatusChangedEvent) {
    this.emit('collection_status_changed', event);
  }

  onUrlStatusChanged(handler: (event: UrlStatusChangedEvent) => void) {
    this.on('url_status_changed', handler);
    return () => this.off('url_status_changed', handler);
  }

  onCollectionStatusChanged(handler: (event: CollectionStatusChangedEvent) => void) {
    this.on('collection_status_changed', handler);
    return () => this.off('collection_status_changed', handler);
  }
}

export const eventBus = new AppEventBus();
