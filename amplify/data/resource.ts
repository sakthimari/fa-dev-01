import { type ClientSchema, a, defineData } from "@aws-amplify/backend";
import { sendInvitation } from '../backend/functions/send-invitation/resource.js';

// ...existing code...

/*== STEP 1 ===============================================================
The section below creates a Todo database table with a "content" field. Try
adding a new "isDone" field as a boolean. The authorization rule below
specifies that any user authenticated via an API key can "create", "read",
"update", and "delete" any "Todo" records.
=========================================================================*/
const schema = a.schema({
  Todo: a
    .model({
      content: a.string(),
    })
    .authorization((allow) => [allow.owner()]),
  
  UserProfile: a
    .model({
      // Basic Info
      firstName: a.string(),
      lastName: a.string(),
      email: a.string().required(), // Make email required
      phone: a.string(),
      
      // Cognito Identity Fields (for efficient querying)
      cognitoUserSub: a.string(), // User Pool Sub ID (UUID from Cognito console)
      cognitoIdentityId: a.string(), // Identity Pool Identity ID
      cognitoUserId: a.string(), // Full federated userId (what Amplify uses as owner)
      
      // Personal Info
      birthday: a.string(),
      gender: a.string(),
      bio: a.string(),
      location: a.string(),
      website: a.string(),
      profession: a.string(),
      company: a.string(),
      
      // Media
      coverPhotoUrl: a.string(),
      profilePhotoUrl: a.string(),
      coverPhotoKey: a.string(),
      profilePhotoKey: a.string(),
      
      // Metadata
      joinDate: a.string(),
      lastActiveAt: a.datetime(), // Track user activity
      isActive: a.boolean().default(true), // For soft delete
      
      // Search & Discovery
      displayName: a.string(), // Computed: firstName + lastName
      searchTerms: a.string(), // Normalized search terms
    })
    .authorization((allow) => [
      allow.owner(),
      allow.authenticated().to(["read"]) // Allow authenticated users to read profiles
    ])
    .secondaryIndexes((index) => [
      index("email"),
      index("cognitoUserSub"), // Index for efficient User Pool Sub queries
      index("cognitoIdentityId"), // Index for Identity Pool queries
      index("cognitoUserId"), // Index for full userId queries
      index("displayName"),
      index("lastActiveAt"),
    ]),

  Post: a
    .model({
      content: a.string(),
      imageKeys: a.string().array(),
      imageUrls: a.string().array(),
      videoKeys: a.string().array(),
      videoUrls: a.string().array(),
      feeling: a.string(),
      authorId: a.string(),
      authorName: a.string(),
      authorProfilePhoto: a.string(),
      createdAt: a.datetime(),
      updatedAt: a.datetime(),
      likes: a.integer().default(0),
      comments: a.integer().default(0),
    })
    .authorization((allow) => [allow.owner(), allow.authenticated().to(["read", "update"])])
    .secondaryIndexes((index) => [index("authorId")]),

  Comment: a
    .model({
      content: a.string().required(),
      postId: a.id().required(),
      authorId: a.string().required(),
      authorName: a.string().required(),
      authorProfilePhoto: a.string(),
      createdAt: a.datetime(),
      updatedAt: a.datetime(),
    })
    .authorization((allow) => [allow.owner(), allow.authenticated().to(["read"])])
    .secondaryIndexes((index) => [index("postId"), index("authorId")]),

  // Custom query for sending invitations
  sendInvitation: a
    .query()
    .arguments({
      recipientEmail: a.string().required(),
      inviteMessage: a.string(),
      invitationId: a.string(),
      inviterName: a.string(),
    })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(sendInvitation)),

  // Invitation model for storing and listing invited friends
  Invitation: a
    .model({
      inviterId: a.string().required(),
      inviterName: a.string().required(),
      inviterAvatar: a.string(),
      recipientEmail: a.string().required(),
      status: a.string().default('pending'),
      sentAt: a.datetime(),
    })
    .authorization((allow) => [allow.authenticated()])
    .secondaryIndexes((index) => [index("inviterId"), index("recipientEmail")]),

  // Connections model for storing user connections
  Connections: a
    .model({
      inviterId: a.string().required(),
      friendId: a.string().required(),
      createdAt: a.datetime(),
    })
    .authorization((allow) => [allow.authenticated()])
    .secondaryIndexes((index) => [index("inviterId"), index("friendId")]),

  BlockedUser: a
    .model({
      blockerId: a.string().required(), // the user who did the blocking
      blockedId: a.string().required(), // the user being blocked
    })
    .authorization((allow) => [allow.authenticated()])
    .secondaryIndexes((index) => [index("blockerId"), index("blockedId")]),

  // Event model for family events
  Event: a
    .model({
      title: a.string().required(),
      description: a.string(),
      location: a.string(),
      startDateTime: a.datetime().required(),
      endDateTime: a.datetime(),
      imageKey: a.string(),
      imageUrl: a.string(),
      organizerId: a.string().required(),
      organizerName: a.string(),
      createdAt: a.datetime(),
      updatedAt: a.datetime(),
    })
    .authorization((allow) => [allow.owner(), allow.authenticated().to(["read"])])
    .secondaryIndexes((index) => [index("organizerId")]),

  // One row per user RSVP'd as going to an event
  EventAttendee: a
    .model({
      eventId: a.id().required(),
      userId: a.string().required(),
      userName: a.string(),
      createdAt: a.datetime(),
    })
    .authorization((allow) => [allow.owner(), allow.authenticated().to(["read"])])
    .secondaryIndexes((index) => [index("eventId"), index("userId")]),

  // A photo/video story that disappears after 24 hours
  Story: a
    .model({
      authorId: a.string().required(),
      authorName: a.string(),
      authorProfilePhoto: a.string(),
      mediaKey: a.string().required(),
      mediaUrl: a.string(),
      mediaType: a.string().default('image'), // 'image' | 'video'
      caption: a.string(),
      createdAt: a.datetime(),
      expiresAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.owner(), allow.authenticated().to(["read"])])
    .secondaryIndexes((index) => [index("authorId")]),

  // A direct message between two family members. Conversations are derived
  // client-side by grouping on (senderId, recipientId) rather than a
  // separate Conversation model.
  Message: a
    .model({
      senderId: a.string().required(),
      senderName: a.string(),
      recipientId: a.string().required(),
      content: a.string().required(),
      createdAt: a.datetime(),
      read: a.boolean().default(false),
    })
    .authorization((allow) => [allow.owner(), allow.authenticated().to(["read", "create", "update"])])
    .secondaryIndexes((index) => [index("senderId"), index("recipientId")]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "userPool",
  },
});

/*== STEP 2 ===============================================================
Go to your frontend source code. From your client-side code, generate a
Data client to make CRUDL requests to your table. (THIS SNIPPET WILL ONLY
WORK IN THE FRONTEND CODE FILE.)

Using JavaScript or Next.js React Server Components, Middleware, Server 
Actions or Pages Router? Review how to generate Data clients for those use
cases: https://docs.amplify.aws/gen2/build-a-backend/data/connect-to-API/
=========================================================================*/

/*
"use client"
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";

const client = generateClient<Schema>() // use this Data client for CRUDL requests
*/

/*== STEP 3 ===============================================================
Fetch records from the database and use them in your frontend component.
(THIS SNIPPET WILL ONLY WORK IN THE FRONTEND CODE FILE.)
=========================================================================*/

/* For example, in a React component, you can use this snippet in your
  function's RETURN statement */
// const { data: todos } = await client.models.Todo.list()

// return <ul>{todos.map(todo => <li key={todo.id}>{todo.content}</li>)}</ul>
