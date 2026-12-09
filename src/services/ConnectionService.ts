import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import { NotificationService } from './NotificationService';

const client = generateClient<Schema>();

/**
 * Retry a request once after a short delay. Amplify occasionally throws a
 * transient "NoSignedUser" error when several GraphQL requests race right
 * after a page load, even though the user is signed in.
 */
async function withRetry<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
	try {
		return await fn();
	} catch (error) {
		console.warn('Request failed, retrying once:', error);
		await new Promise((resolve) => setTimeout(resolve, 500));
		try {
			return await fn();
		} catch (retryError) {
			console.error('Request failed again after retry:', retryError);
			return fallback;
		}
	}
}

export async function getConnections(userId: string): Promise<Array<{ id: string; friendId: string; inviterId: string; createdAt: string | null }>> {
	// Fetch connections where user is either inviter or friend
	const [inviterConnections, friendConnections] = await Promise.all([
		withRetry(() => client.models.Connections.list({
			filter: { inviterId: { eq: userId } }
		}), { data: [] }),
		withRetry(() => client.models.Connections.list({
			filter: { friendId: { eq: userId } }
		}), { data: [] })
	]);

	// Combine and normalize connections
	const connections = [
		...(inviterConnections.data || [])
			.filter(conn => String(conn.friendId) !== String(userId)) // Filter out self-connections from inviter side
			.map(conn => ({
				id: conn.id,
				friendId: conn.friendId,
				inviterId: conn.inviterId,
				createdAt: conn.createdAt
			})),
		...(friendConnections.data || [])
			.filter(conn => String(conn.inviterId) !== String(userId)) // Filter out self-connections from friend side
			.map(conn => ({
				id: conn.id,
				friendId: conn.inviterId, // When user is the friend, the other user is the inviter
				inviterId: conn.friendId,
				createdAt: conn.createdAt
			}))
	];

	// CRITICAL FIX: Remove duplicates and ensure user never appears as their own friend
	const uniqueConnections = connections.filter((conn, index, self) => {
		const currentUserId = String(userId);
		const friendId = String(conn.friendId);
		
		return (
			// Remove duplicates based on friendId
			index === self.findIndex(c => String(c.friendId) === friendId) &&
			// CRITICAL: Ensure the friendId is never the current user (with type safety)
			friendId !== currentUserId
		);
	});

	return uniqueConnections;
}

/**
 * Remove a connection between two users. Connections are stored as a row in
 * each direction (inviterId/friendId), so both rows for this pair are deleted.
 */
export async function removeConnection(userId: string, friendId: string): Promise<{ success: boolean; error?: string }> {
	try {
		const [asInviter, asFriend] = await Promise.all([
			client.models.Connections.list({
				filter: { inviterId: { eq: userId }, friendId: { eq: friendId } }
			}),
			client.models.Connections.list({
				filter: { inviterId: { eq: friendId }, friendId: { eq: userId } }
			})
		]);

		const rowsToDelete = [...(asInviter.data || []), ...(asFriend.data || [])];

		await Promise.all(
			rowsToDelete.map(row => client.models.Connections.delete({ id: row.id }))
		);

		return { success: true };
	} catch (error) {
		console.error('Error removing connection:', error);
		return {
			success: false,
			error: error instanceof Error ? error.message : 'Failed to remove connection'
		};
	}
}

/**
 * Block a user: removes any existing connection between the two users and
 * records the block so the blocked user no longer shows up as connected.
 */
export async function blockUser(userId: string, blockedId: string): Promise<{ success: boolean; error?: string }> {
	try {
		await removeConnection(userId, blockedId);

		const { data: existing } = await client.models.BlockedUser.list({
			filter: { blockerId: { eq: userId }, blockedId: { eq: blockedId } }
		});

		if (!existing || existing.length === 0) {
			await client.models.BlockedUser.create({ blockerId: userId, blockedId });
		}

		return { success: true };
	} catch (error) {
		console.error('Error blocking user:', error);
		return {
			success: false,
			error: error instanceof Error ? error.message : 'Failed to block user'
		};
	}
}

/**
 * Get friends list with their profiles
 */
export async function getFriendsWithProfiles(userId: string): Promise<Array<{
	id: string;
	friendId: string;
	profile: {
		firstName?: string;
		lastName?: string;
		profilePhotoUrl?: string;
		profession?: string;
		email?: string;
	} | null;
	connectionDate: string | null;
}>> {
	try {
		const connections = await getConnections(userId);
		console.log('Found connections for user:', userId, connections.length);

		// Fetch profiles for all friends
		const friendsWithProfiles = await Promise.all(
			connections.map(async (connection) => {
				try {
					const profileResponse = await client.models.UserProfile.list({
						filter: { owner: { eq: connection.friendId } }
					});

					const profile = profileResponse.data?.[0] || null;
					console.log('Friend profile for', connection.friendId, ':', profile);

					return {
						id: connection.id,
						friendId: connection.friendId,
						profile: profile ? {
							firstName: profile.firstName || undefined,
							lastName: profile.lastName || undefined,
							profilePhotoUrl: profile.profilePhotoUrl || undefined,
							profession: profile.profession || undefined,
							email: profile.email || undefined,
						} : null,
						connectionDate: connection.createdAt,
					};
				} catch (error) {
					console.error('Error fetching profile for friend:', connection.friendId, error);
					return {
						id: connection.id,
						friendId: connection.friendId,
						profile: null,
						connectionDate: connection.createdAt,
					};
				}
			})
		);

		return friendsWithProfiles;
	} catch (error) {
		console.error('Error getting friends with profiles:', error);
		return [];
	}
}

export class ConnectionService {
	/**
	 * When a user registers, update invitation status and create connection
	 */
	static async handleRegistration(newUserEmail: string, newUserId: string) {
		console.log('=== ConnectionService.handleRegistration ===');
		console.log('New user email:', newUserEmail);
		console.log('New user ID:', newUserId);
		
		// Find invitation for this email
		const invitations = await client.models.Invitation.list({
			filter: { recipientEmail: { eq: newUserEmail } }
		});
		
		console.log('Found invitations:', invitations.data?.length || 0);
		
		if (!invitations.data || invitations.data.length === 0) {
			console.log('No invitations found for email:', newUserEmail);
			return;
		}
		
		for (const invite of invitations.data) {
			console.log('Processing invitation:', invite);
			console.log('Inviter ID:', invite.inviterId);
			console.log('Recipient email:', invite.recipientEmail);
			
			// Update invitation status
			await client.models.Invitation.update({
				id: invite.id,
				status: 'registered'
			});
			
			// Create connection
			await client.models.Connections.create({
				inviterId: invite.inviterId,
				friendId: newUserId,
				createdAt: new Date().toISOString(),
			});
			
			// Get inviter's profile information to create personalized notification.
			// invite.inviterId is the inviter's Cognito user ID, not the UserProfile
			// record's own `id`, so it must be looked up via ProfileService (which
			// matches on cognitoUserId/owner) rather than UserProfile.get({ id }).
			try {
				const { ProfileService } = await import('./ProfileService');
				const inviterProfile = await ProfileService.getProfileByUserId(invite.inviterId);
				console.log('Inviter profile:', inviterProfile);

				const resolvedName = [inviterProfile?.firstName, inviterProfile?.lastName]
					.filter(Boolean)
					.join(' ')
					.trim();
				// Fall back to the name already resolved and stored on the invitation
				// at send time, then to a generic label if neither is available.
				const inviterName = resolvedName || invite.inviterName || 'A family member';
				const inviterAvatar = inviterProfile?.profilePhotoKey || (invite as any).inviterAvatar || undefined;

				console.log('Creating friend request notification with:', { newUserId, inviterName, inviterAvatar });

				// Create friend request notification for the newly registered user
				const notificationResult = await NotificationService.createFriendRequestNotification(
					newUserId,
					inviterName,
					inviterAvatar,
					invite.inviterId // Pass the inviter ID
				);

				console.log('Notification creation result:', notificationResult);

				console.log(`Created friend request notification for ${newUserEmail} from ${inviterName}`);
			} catch (error) {
				console.warn('Could not create friend request notification:', error);
				// Fallback: use the name already stored on the invitation, if any
				const fallbackResult = await NotificationService.createFriendRequestNotification(
					newUserId,
					invite.inviterName || 'A family member',
					undefined,
					invite.inviterId // Still pass the inviter ID if available
				);
				console.log('Fallback notification result:', fallbackResult);
			}
		}
		
		console.log('=== End ConnectionService.handleRegistration ===');
	}

	/**
	 * Create a connection between two users (accept friend request)
	 */
	static async createConnection(currentUserId: string, friendUserId: string): Promise<{ success: boolean; error?: string }> {
		try {
			console.log('=== Start ConnectionService.createConnection ===');
			console.log('Creating connection between:', currentUserId, 'and', friendUserId);

			if (!client.models?.Connections) {
				console.warn('Connections model not available, skipping database creation');
				return { success: true }; // Return success since we don't have the model yet
			}

			// Create connection from current user to friend
			const connection1 = await client.models.Connections.create({
				inviterId: currentUserId,
				friendId: friendUserId,
				createdAt: new Date().toISOString(),
			});

			console.log('Created connection 1:', connection1);

			// Create reciprocal connection from friend to current user
			const connection2 = await client.models.Connections.create({
				inviterId: friendUserId,
				friendId: currentUserId,
				createdAt: new Date().toISOString(),
			});

			console.log('Created connection 2:', connection2);

			console.log('=== End ConnectionService.createConnection ===');
			return { success: true };

		} catch (error) {
			console.error('Error creating connection:', error);
			return { 
				success: false, 
				error: error instanceof Error ? error.message : 'Failed to create connection' 
			};
		}
	}
}
