import React, { useState, useEffect } from 'react';
import { Card, Button, Spinner, Alert, Modal } from 'react-bootstrap';
import { useAuth } from '../context/AuthProvider';
import { getFriendsWithProfiles } from '../services/ConnectionService';

// Helper function for avatar generation with fallback
const getProfilePhotoWithFallback = (profilePhotoUrl: string | null, userName: string): string => {
	if (profilePhotoUrl && profilePhotoUrl.trim() !== '') {
		return profilePhotoUrl;
	}

	// Generate initials-based avatar URL using a service like UI Avatars
	const initials = userName
		.split(' ')
		.map(name => name.charAt(0).toUpperCase())
		.join('')
		.substring(0, 2);

	// Using UI Avatars service for consistent avatar generation
	const backgroundColor = '007bff'; // Bootstrap primary color
	const textColor = 'ffffff';
	const size = 200;

	return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&size=${size}&background=${backgroundColor}&color=${textColor}&bold=true&format=png`;
};

interface Friend {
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
}

interface FriendsListProps {
	onFriendSelect?: (friendId: string) => void;
	showActions?: boolean;
	maxDisplay?: number;
}

const FriendsList: React.FC<FriendsListProps> = ({ 
	onFriendSelect, 
	showActions = true, 
	maxDisplay 
}) => {
	const { user } = useAuth();
	const [friends, setFriends] = useState<Friend[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [showModal, setShowModal] = useState(false);
	const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);

	useEffect(() => {
		loadFriends();
	}, [user]);

	const loadFriends = async () => {
		if (!user?.username) {
			setLoading(false);
			return;
		}

		try {
			setLoading(true);
			setError(null);
			
			const friendsData = await getFriendsWithProfiles(user.username);
			console.log('Loaded friends:', friendsData);
			
			setFriends(friendsData);
		} catch (err) {
			console.error('Error loading friends:', err);
			setError('Failed to load friends list');
		} finally {
			setLoading(false);
		}
	};

	const handleFriendClick = (friend: Friend) => {
		if (onFriendSelect) {
			onFriendSelect(friend.friendId);
		} else {
			setSelectedFriend(friend);
			setShowModal(true);
		}
	};

	const getDisplayName = (friend: Friend) => {
		if (!friend.profile) return 'Unknown User';
		
		const { firstName, lastName, email } = friend.profile;
		
		if (firstName && lastName) {
			return `${firstName} ${lastName}`;
		}
		if (firstName) return firstName;
		if (lastName) return lastName;
		if (email) return email.split('@')[0];
		return 'Unknown User';
	};

	const getAvatarUrl = (friend: Friend) => {
		return getProfilePhotoWithFallback(
			friend.profile?.profilePhotoUrl || '',
			getDisplayName(friend)
		);
	};

	const displayedFriends = maxDisplay ? friends.slice(0, maxDisplay) : friends;

	if (loading) {
		return (
			<div className="text-center p-4">
				<Spinner animation="border" size="sm" />
				<div className="mt-2">Loading friends...</div>
			</div>
		);
	}

	if (error) {
		return (
			<Alert variant="danger" className="m-3">
				{error}
				<Button 
					variant="outline-danger" 
					size="sm" 
					className="ms-2"
					onClick={loadFriends}
				>
					Retry
				</Button>
			</Alert>
		);
	}

	if (friends.length === 0) {
		return (
			<div className="text-center p-4 text-muted">
				<i className="bi bi-people fs-1 mb-3 d-block"></i>
				<h6>No friends yet</h6>
				<p className="small">Connect with people to see them here</p>
			</div>
		);
	}

	return (
		<>
			<div className="friends-list">
				{displayedFriends.map((friend) => (
					<Card 
						key={friend.id} 
						className="mb-2 shadow-sm"
						style={{ cursor: onFriendSelect ? 'pointer' : 'default' }}
						onClick={() => handleFriendClick(friend)}
					>
						<Card.Body className="p-3">
							<div className="d-flex align-items-center">
								<div className="position-relative me-3">
									<img
										src={getAvatarUrl(friend)}
										alt={getDisplayName(friend)}
										className="rounded-circle"
										width="48"
										height="48"
										style={{ objectFit: 'cover' }}
										onError={(e) => {
											const target = e.target as HTMLImageElement;
											target.src = getProfilePhotoWithFallback(
												'',
												getDisplayName(friend)
											);
										}}
									/>
									<span 
										className="position-absolute bottom-0 end-0 bg-success rounded-circle"
										style={{ width: '12px', height: '12px', border: '2px solid white' }}
									></span>
								</div>
								
								<div className="flex-grow-1">
									<h6 className="mb-1 fw-semibold">
										{getDisplayName(friend)}
									</h6>
									{friend.profile?.profession && (
										<p className="text-muted small mb-1">
											{friend.profile.profession}
										</p>
									)}
									{friend.connectionDate && (
										<p className="text-muted small mb-0">
											Connected {new Date(friend.connectionDate).toLocaleDateString()}
										</p>
									)}
								</div>

								{showActions && (
									<div className="d-flex flex-column gap-1">
										<Button 
											variant="outline-primary" 
											size="sm"
											onClick={(e) => {
												e.stopPropagation();
												// Add message functionality
												console.log('Message friend:', friend.friendId);
											}}
										>
											<i className="bi bi-chat-dots me-1"></i>
											Message
										</Button>
									</div>
								)}
							</div>
						</Card.Body>
					</Card>
				))}

				{maxDisplay && friends.length > maxDisplay && (
					<Card className="text-center">
						<Card.Body className="py-2">
							<Button 
								variant="link" 
								size="sm"
								onClick={() => console.log('Show all friends')}
							>
								View all {friends.length} friends
							</Button>
						</Card.Body>
					</Card>
				)}
			</div>

			{/* Friend Detail Modal */}
			<Modal show={showModal} onHide={() => setShowModal(false)} centered>
				<Modal.Header closeButton>
					<Modal.Title>
						{selectedFriend ? getDisplayName(selectedFriend) : 'Friend Profile'}
					</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{selectedFriend && (
						<div className="text-center">
							<img
								src={getAvatarUrl(selectedFriend)}
								alt={getDisplayName(selectedFriend)}
								className="rounded-circle mb-3"
								width="80"
								height="80"
								style={{ objectFit: 'cover' }}
							/>
							<h5>{getDisplayName(selectedFriend)}</h5>
							{selectedFriend.profile?.profession && (
								<p className="text-muted">{selectedFriend.profile.profession}</p>
							)}
							{selectedFriend.connectionDate && (
								<p className="small text-muted">
									Connected on {new Date(selectedFriend.connectionDate).toLocaleDateString()}
								</p>
							)}
						</div>
					)}
				</Modal.Body>
				<Modal.Footer>
					<Button variant="secondary" onClick={() => setShowModal(false)}>
						Close
					</Button>
					<Button 
						variant="primary"
						onClick={() => {
							// Add message functionality
							console.log('Message friend:', selectedFriend?.friendId);
							setShowModal(false);
						}}
					>
						<i className="bi bi-chat-dots me-1"></i>
						Send Message
					</Button>
				</Modal.Footer>
			</Modal>
		</>
	);
};

export default FriendsList;
