type SSEEventHandler = (event: string, data: unknown) => void;

export class SSEClient {
  private eventSource: EventSource | null = null;
  private handlers = new Set<SSEEventHandler>();
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  private reconnectDelay = 1000;
  private maxReconnectDelay = 30000;

  connect(url: string) {
    this.disconnect();

    const eventSource = new EventSource(url, { withCredentials: true });
    this.eventSource = eventSource;

    const eventTypes = ['url_status_changed', 'collection_status_changed', 'notification_created', 'repo_analysis_progress'];

    for (const type of eventTypes) {
      eventSource.addEventListener(type, (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          for (const handler of this.handlers) {
            handler(type, data);
          }
        } catch {
          // Ignore parse errors
        }
      });
    }

    eventSource.onopen = () => {
      this.reconnectDelay = 1000;
    };

    eventSource.onerror = () => {
      this.eventSource?.close();
      this.eventSource = null;
      this.scheduleReconnect(url);
    };
  }

  disconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  onEvent(handler: SSEEventHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  private scheduleReconnect(url: string) {
    this.reconnectTimeout = setTimeout(() => {
      this.connect(url);
    }, this.reconnectDelay);
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay);
  }
}
