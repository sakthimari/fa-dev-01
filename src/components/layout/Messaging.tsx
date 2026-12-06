import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { timeSince } from '@/utils/date'
import { MessageService, type ConversationSummary } from '@/services/MessageService'

const Messaging = () => {
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    MessageService.getConversations()
      .then(setConversations)
      .catch((error) => console.error('Error loading conversations:', error))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <p className="text-muted small">Loading family chats...</p>
  }

  if (conversations.length === 0) {
    return <p className="text-muted small">No family connected yet.</p>
  }

  return (
    <ul className="list-unstyled">
      {conversations.slice(0, 6).map((conversation) => (
        <li className="mt-3 hstack gap-3 align-items-center position-relative" key={conversation.userId}>
          <div className="avatar">
            <img
              className="avatar-img rounded-circle"
              src={conversation.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(conversation.name)}`}
              alt={conversation.name}
            />
          </div>
          <div className="overflow-hidden">
            <Link className="h6 mb-0 stretched-link" to="/messaging">
              {conversation.name}
            </Link>
            <div className="small text-secondary text-truncate">{conversation.lastMessage}</div>
          </div>
          {conversation.unreadCount > 0 && (
            <span className="badge bg-success rounded-pill ms-auto">{conversation.unreadCount}</span>
          )}
          {conversation.lastMessageTime && (
            <div className="small ms-auto text-nowrap">{timeSince(new Date(conversation.lastMessageTime))}</div>
          )}
        </li>
      ))}

      <li className="mt-3 d-grid">
        <Link className="btn btn-primary-soft" to="/messaging">
          See all in messaging
        </Link>
      </li>
    </ul>
  )
}
export default Messaging
