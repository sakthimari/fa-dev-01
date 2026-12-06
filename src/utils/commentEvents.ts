/**
 * Simple event system for real-time comment updates
 */
class CommentEventEmitter {
  private listeners: { [key: string]: Function[] } = {};

  on(event: string, callback: Function) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event: string, callback: Function) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
  }

  emit(event: string, data?: any) {
    if (!this.listeners[event]) return;
    this.listeners[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error('Error in comment event listener:', error);
      }
    });
  }
}

// Global event emitter instance
export const commentEvents = new CommentEventEmitter();

// Event types
export const COMMENT_EVENTS = {
  COMMENT_CREATED: 'comment:created',
  COMMENT_DELETED: 'comment:deleted',
  COMMENT_UPDATED: 'comment:updated',
  COMMENTS_REFRESHED: 'comments:refreshed'
} as const;

export type CommentEventData = {
  postId: string;
  commentId?: string;
  authorId?: string;
  action: 'created' | 'deleted' | 'updated' | 'refreshed';
  timestamp: string;
};
