import { useEffect, useState } from 'react'
import { Card, Col, Container, Row } from 'react-bootstrap'
import ChatArea from './components/ChatArea'
import ChatUserList from './components/ChatUserList'
import PageMetaData from '@/components/PageMetaData'
import { MessageService, type ConversationSummary } from '@/services/MessageService'

const Messaging = () => {
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<ConversationSummary | null>(null)

  const loadConversations = async () => {
    try {
      const data = await MessageService.getConversations()
      setConversations(data)
      setSelected((prev) => {
        if (!prev) return prev
        const updated = data.find((c) => c.userId === prev.userId)
        return updated || prev
      })
    } catch (error) {
      console.error('Error loading conversations:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadConversations()
    const unsubscribe = MessageService.subscribeToNewMessages(() => {
      loadConversations()
    })
    return unsubscribe
  }, [])

  const handleSelect = (conversation: ConversationSummary) => {
    setSelected(conversation)
    setConversations((prev) => prev.map((c) => (c.userId === conversation.userId ? { ...c, unreadCount: 0 } : c)))
  }

  const unreadTotal = conversations.reduce((sum, c) => sum + c.unreadCount, 0)

  return (
    <>
      <PageMetaData title="Messaging" />
      <main>
        <Container>
          <Row className="gx-0">
            <Col lg={4} xxl={3} className={selected ? 'd-none d-lg-block' : ''}>
              <Card className="card-body border-end-0 border-bottom-0 rounded-bottom-0">
                <h1 className="h5 mb-0">
                  Family chats {unreadTotal > 0 && <span className="badge bg-success bg-opacity-10 text-success">{unreadTotal}</span>}
                </h1>
              </Card>
              <nav className="navbar navbar-light navbar-expand-lg mx-0">
                <ChatUserList
                  conversations={conversations}
                  loading={loading}
                  selectedUserId={selected?.userId || null}
                  onSelect={handleSelect}
                />
              </nav>
            </Col>
            <Col lg={8} xxl={9} className={!selected ? 'd-none d-lg-block' : ''}>
              <ChatArea conversation={selected} onBack={() => setSelected(null)} />
            </Col>
          </Row>
        </Container>
      </main>
    </>
  )
}
export default Messaging
