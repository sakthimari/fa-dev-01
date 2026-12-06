import { useEffect, useRef, useState } from 'react'
import { Button, Card, CardBody, CardFooter } from 'react-bootstrap'
import { FaPaperPlane } from 'react-icons/fa'
import clsx from 'clsx'
import { getCurrentUser } from 'aws-amplify/auth'
import { MessageService, type ChatMessage, type ConversationSummary } from '@/services/MessageService'

const formatTime = (dateString: string) => {
  try {
    return new Date(dateString).toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true })
  } catch {
    return ''
  }
}

const AlwaysScrollToBottom = ({ dep }: { dep: unknown }) => {
  const elementRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    elementRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [dep])
  return <div ref={elementRef} />
}

interface ChatAreaProps {
  conversation: ConversationSummary | null
  onBack?: () => void
}

const ChatArea = ({ conversation, onBack }: ChatAreaProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    getCurrentUser().then((u) => setCurrentUserId(u.userId))
  }, [])

  useEffect(() => {
    if (!conversation) return
    let cancelled = false

    const load = async () => {
      setLoading(true)
      try {
        const data = await MessageService.getMessagesWith(conversation.userId)
        if (!cancelled) setMessages(data)
        await MessageService.markConversationRead(conversation.userId)
      } catch (error) {
        console.error('Error loading conversation:', error)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()

    const unsubscribe = MessageService.subscribeToNewMessages((message) => {
      if (message.senderId === conversation.userId || message.recipientId === conversation.userId) {
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]))
      }
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [conversation?.userId])

  const handleSend = async () => {
    if (!conversation || !draft.trim()) return
    setSending(true)
    try {
      const sent = await MessageService.sendMessage(conversation.userId, draft.trim())
      setMessages((prev) => [...prev, sent])
      setDraft('')
    } catch (error) {
      console.error('Error sending message:', error)
    } finally {
      setSending(false)
    }
  }

  if (!conversation) {
    return (
      <Card className="card-chat rounded-start-lg-0 border-start-lg-0 h-100">
        <CardBody className="d-flex align-items-center justify-content-center text-muted">
          Select a family member to start chatting
        </CardBody>
      </Card>
    )
  }

  return (
    <Card className="card-chat rounded-start-lg-0 border-start-lg-0">
      <CardBody className="h-100">
        <div className="h-100 d-flex flex-column">
          <div className="d-flex align-items-center mb-2">
            {onBack && (
              <Button variant="link" className="d-lg-none p-0 me-2" onClick={onBack}>
                ←
              </Button>
            )}
            <div className="flex-shrink-0 avatar me-2">
              <img
                className="avatar-img rounded-circle"
                src={conversation.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(conversation.name)}`}
                alt={conversation.name}
              />
            </div>
            <h6 className="mb-0">{conversation.name}</h6>
          </div>

          <hr />

          <div className="flex-grow-1 overflow-auto" style={{ minHeight: 0 }}>
            {loading ? (
              <p className="text-muted small text-center">Loading messages...</p>
            ) : messages.length === 0 ? (
              <p className="text-muted small text-center">No messages yet. Say hello!</p>
            ) : (
              messages.map((message) => {
                const mine = message.senderId === currentUserId
                return (
                  <div className={clsx('d-flex mb-2', { 'justify-content-end text-end': mine })} key={message.id}>
                    <div
                      className={clsx('p-2 px-3 rounded-2', mine ? 'bg-primary text-white' : 'bg-light text-secondary')}
                      style={{ maxWidth: '75%' }}
                    >
                      <div>{message.content}</div>
                      <div className={clsx('small mt-1', mine ? 'text-white-50' : 'text-muted')}>{formatTime(message.createdAt)}</div>
                    </div>
                  </div>
                )
              })
            )}
            <AlwaysScrollToBottom dep={messages.length} />
          </div>
        </div>
      </CardBody>
      <CardFooter>
        <form
          className="d-flex align-items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
        >
          <input
            className="form-control"
            placeholder="Type a message"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={sending}
          />
          <Button variant="primary" type="submit" size="sm" disabled={sending || !draft.trim()}>
            <FaPaperPlane className="fs-6" />
          </Button>
        </form>
      </CardFooter>
    </Card>
  )
}
export default ChatArea
