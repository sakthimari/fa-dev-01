import { type ClientSchema, a, defineData } from "@aws-amplify/backend";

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
      email: a.string().required(),
      phone: a.string(),
      
      // Personal Info
      birthday: a.string(),
      gender: a.string(),
      bio: a.string(),
      location: a.string(),
      website: a.string(),
      profession: a.string(),
      company: a.string(),
      
      // Media - THESE ARE THE IMPORTANT FIELDS
      coverPhotoUrl: a.string(),
      profilePhotoUrl: a.string(),
      coverPhotoKey: a.string(),
      profilePhotoKey: a.string(),
      
      // Metadata
      joinDate: a.string(),
      lastActiveAt: a.datetime(),
      isActive: a.boolean().default(true),
    })
    .authorization((allow) => [allow.owner()])
    .secondaryIndexes((index) => [index("email")]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "userPool",
  },
});
