import { Badge } from 'react-bootstrap'
import { timeSince } from '@/utils/date'
import type { ConversationSummary } from '@/services/MessageService'

interface ChatUserListProps {
  conversations: ConversationSummary[]
  loading: boolean
  selectedUserId: string | null
  onSelect: (conversation: ConversationSummary) => void
}

const ChatUserList = ({ conversations, loading, selectedUserId, onSelect }: ChatUserListProps) => {
  if (loading) {
    return <p className="text-muted small p-3">Loading your family...</p>
  }

  if (conversations.length === 0) {
    return (
      <div className="text-center p-3">
        <p className="text-muted small mb-0">No family connected yet.</p>
      </div>
    )
  }

  return (
    <ul className="list-unstyled mb-0">
      {conversations.map((conversation) => (
        <li
          key={conversation.userId}
          role="button"
          onClick={() => onSelect(conversation)}
          className={`d-flex align-items-center gap-2 p-3 border-bottom ${selectedUserId === conversation.userId ? 'bg-light' : ''}`}
        >
          <div className="flex-shrink-0 avatar">
            <img
              className="avatar-img rounded-circle"
              src={conversation.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(conversation.name)}`}
              alt={conversation.name}
            />
          </div>
          <div className="overflow-hidden flex-grow-1">
            <h6 className="mb-0 text-truncate">{conversation.name}</h6>
            <div className="small text-secondary text-truncate">{conversation.lastMessage}</div>
          </div>
          <div className="text-end flex-shrink-0">
            {conversation.lastMessageTime && (
              <div className="small text-nowrap text-muted">{timeSince(new Date(conversation.lastMessageTime))}</div>
            )}
            {conversation.unreadCount > 0 && (
              <Badge bg="success" pill className="mt-1">
                {conversation.unreadCount}
              </Badge>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
export default ChatUserList
