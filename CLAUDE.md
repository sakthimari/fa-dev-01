# Claude Code Configuration

## Project Overview
**fa-dev-01** is a React/TypeScript social networking application built with:
- **Frontend**: React 18 + Vite + TypeScript
- **Backend**: AWS Amplify + AWS SES (email)
- **Styling**: SCSS + Bootstrap 5
- **State Management**: React hooks + AWS Amplify
- **Form Management**: React Hook Form + Yup validation

This is a full-stack social platform with features for posts, comments, followers, messaging, events, blogs, and more.

## Project Structure

```
src/
├── app/                    # Next.js-style routing (Vite file-based routing)
│   ├── (plain)/           # Public pages (auth, landing, events)
│   └── (social)/          # Authenticated social features
│       ├── feed/          # Main feed, posts, albums, groups
│       ├── profile/       # User profiles, connections
│       ├── (with-topbar)/ # Pages with top navigation
│       └── ...
├── components/            # Reusable React components
├── services/              # API/database services (Amplify, Cognito)
├── context/              # React context for global state
├── assets/               # Images, icons, data files
├── layouts/              # Layout wrapper components
├── routes/               # Route definitions
└── styles/               # SCSS stylesheets
```

## Key Services & Patterns

### Data Services
Located in `src/services/`:
- **PostService**: Create, fetch, delete posts
- **CommentService**: Comment CRUD operations
- **ProfileService**: User profile management
- **ConnectionService**: Follow/unfollow relationships
- **EmailInvitationService**: Email invitations
- All services use AWS Amplify DataStore or Cognito

### Amplify Configuration
- `amplify/data/resource.ts`: Data schema and resolvers
- Uses Cognito for authentication (`owner` fields auto-populated)
- DataStore for real-time sync

### Common Patterns
1. **Service-based architecture**: Logic lives in service classes, components are thin
2. **TypeScript everywhere**: Strict typing throughout
3. **React Hook Form**: For form handling with Yup validation
4. **AWS Cognito integration**: User identity via `userId` from auth context
5. **Modular components**: Break large components into smaller, focused pieces

## Development Workflow

### Start Dev Server
```bash
npm run dev
```
Runs Vite dev server on `http://localhost:5173`

### Build & Preview
```bash
npm run build
npm run preview
```

### Linting
```bash
npm run lint
```

## Important Notes

### Cognito User IDs
- Users authenticated via AWS Cognito
- User ID available from auth context (`@aws-amplify/ui-react`)
- Database `owner` field is auto-populated with current user's ID
- Don't manually set owner fields

### Amplify DataStore
- Real-time sync enabled
- Use DataStore for all database operations
- Schema is in `amplify/data/resource.ts`
- Changes require `amplify push` to deploy backend

### File Conventions
- Service files: `[Feature]Service.ts`
- Component folders: `[FeatureName]/index.tsx` or `[FeatureName].tsx`
- Pages: `page.tsx` (Vite file-based routing)
- API routes: Would be in `api/` folder if needed

## Common Tasks

### Adding a New Feature
1. Create service in `src/services/[Feature]Service.ts`
2. Create components in `src/components/` or `src/app/(social)/[feature]/`
3. Wire up in routes: `src/routes/index.tsx`
4. Add navigation: `src/assets/data/menu-items.ts`

### Fixing Database Issues
- Check Amplify schema: `amplify/data/resource.ts`
- Verify service queries/mutations
- Check owner/authorization rules
- Test with DataStore directly if needed

### Working with Comments
- CommentService in `src/services/CommentService.ts`
- Comment count logic: Check for aggregation vs querying
- Real-time updates via DataStore subscriptions

### Email Invitations
- EmailInvitationService handles SES integration
- Uses AWS SES for email delivery
- Check service for template/content

## Testing & Debugging

### Check Console
- Browser DevTools for frontend errors
- Check Amplify logs for backend issues
- DataStore sync status visible in Amplify config

### Common Issues
- **404 or missing data**: Check Amplify schema and authorization rules
- **Comments not showing**: Verify CommentService query and DataStore model
- **Images not loading**: Check S3 bucket configuration in Amplify
- **Email not sending**: Verify SES configuration and sender email verification

## Dependencies to Know
- `@aws-amplify/*`: Backend integration
- `react-hook-form`: Form management
- `yup`: Schema validation
- `react-bootstrap`: UI components
- `date-fns`: Date manipulation
- `axios`: HTTP client (for some services)
- `react-icons`: Icon library

---

**Last Updated**: 2026-03-14
**Git Status**: Active development with modifications to social features, comments, and notifications
