import { generateClient } from 'aws-amplify/data'
import { getCurrentUser } from 'aws-amplify/auth'
import type { Schema } from '../../amplify/data/resource'
import { ProfileService } from './ProfileService'
import { getConnections } from './ConnectionService'

const client = generateClient<Schema>()

export interface ChatMessage {
  id: string
  senderId: string
  senderName: string
  recipientId: string
  content: string
  createdAt: string
  read: boolean
}

export interface ConversationSummary {
  userId: string
  name: string
  avatar: string
  lastMessage: string
  lastMessageTime: string
  unreadCount: number
}

export class MessageService {
  /** One conversation per family connection, including those with no messages yet */
  static async getConversations(): Promise<ConversationSummary[]> {
    const user = await getCurrentUser()
    const connections = await getConnections(user.userId)

    const [sent, received] = await Promise.all([
      client.models.Message.list({ filter: { senderId: { eq: user.userId } }, limit: 500 }),
      client.models.Message.list({ filter: { recipientId: { eq: user.userId } }, limit: 500 }),
    ])
    const allMessages = [...(sent.data || []), ...(received.data || [])]

    const byOther = new Map<string, typeof allMessages>()
    for (const conn of connections) {
      byOther.set(conn.friendId, [])
    }
    for (const message of allMessages) {
      const otherId = message.senderId === user.userId ? message.recipientId : message.senderId
      if (!byOther.has(otherId)) byOther.set(otherId, [])
      byOther.get(otherId)!.push(message)
    }

    const summaries = await Promise.all(
      Array.from(byOther.entries()).map(async ([otherId, msgs]) => {
        const profile = await ProfileService.getProfileByUserId(otherId)
        const name = (profile?.firstName || profile?.lastName)
          ? `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim()
          : 'Family member'
        const sorted = [...msgs].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
        const last = sorted[0]
        const unreadCount = msgs.filter((m) => m.recipientId === user.userId && !m.read).length

        return {
          userId: otherId,
          name,
          avatar: profile?.profilePhotoUrl || '',
          lastMessage: last?.content || 'Say hello!',
          lastMessageTime: last?.createdAt || '',
          unreadCount,
        }
      })
    )

    summaries.sort((a, b) => {
      if (a.lastMessageTime && b.lastMessageTime) {
        return new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime()
      }
      if (a.lastMessageTime) return -1
      if (b.lastMessageTime) return 1
      return a.name.localeCompare(b.name)
    })

    return summaries
  }

  static async getMessagesWith(otherUserId: string): Promise<ChatMessage[]> {
    const user = await getCurrentUser()
    const [sent, received] = await Promise.all([
      client.models.Message.list({ filter: { senderId: { eq: user.userId }, recipientId: { eq: otherUserId } }, limit: 500 }),
      client.models.Message.list({ filter: { senderId: { eq: otherUserId }, recipientId: { eq: user.userId } }, limit: 500 }),
    ])
    const all = [...(sent.data || []), ...(received.data || [])]
      .sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime())

    return all.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.senderName || '',
      recipientId: m.recipientId,
      content: m.content,
      createdAt: m.createdAt || '',
      read: !!m.read,
    }))
  }

  static async sendMessage(recipientId: string, content: string): Promise<ChatMessage> {
    const user = await getCurrentUser()
    const profile = await ProfileService.getProfile()
    const senderName = (profile?.firstName || profile?.lastName)
      ? `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim()
      : 'Someone'
    const createdAt = new Date().toISOString()

    const { data, errors } = await client.models.Message.create({
      senderId: user.userId,
      senderName,
      recipientId,
      content,
      createdAt,
      read: false,
    })

    if (errors && errors.length > 0) {
      throw new Error(errors[0].message || 'Failed to send message')
    }

    return {
      id: data!.id,
      senderId: user.userId,
      senderName,
      recipientId,
      content,
      createdAt,
      read: false,
    }
  }

  static async markConversationRead(otherUserId: string): Promise<void> {
    const user = await getCurrentUser()
    const { data } = await client.models.Message.list({
      filter: { senderId: { eq: otherUserId }, recipientId: { eq: user.userId }, read: { eq: false } },
    })
    await Promise.all((data || []).map((m) => client.models.Message.update({ id: m.id, read: true })))
  }

  /** Real-time: fires whenever a new message involving the current user is created */
  static subscribeToNewMessages(onMessage: (message: ChatMessage) => void): () => void {
    const subscription = client.models.Message.onCreate().subscribe({
      next: (m) => {
        onMessage({
          id: m.id,
          senderId: m.senderId,
          senderName: m.senderName || '',
          recipientId: m.recipientId,
          content: m.content,
          createdAt: m.createdAt || new Date().toISOString(),
          read: !!m.read,
        })
      },
      error: (error) => console.error('Message subscription error:', error),
    })
    return () => subscription.unsubscribe()
  }
}
