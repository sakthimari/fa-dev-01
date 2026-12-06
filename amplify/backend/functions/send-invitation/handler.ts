import { SES, SendEmailCommand } from '@aws-sdk/client-ses';

const sesClient = new SES({ region: process.env.AWS_REGION || 'us-east-1' });

interface InvitationArgs {
  recipientEmail: string;
  inviteMessage?: string;
  invitationId?: string;
  inviterName?: string;
}

interface AppSyncIdentity {
  claims?: any;
  username?: string;
}

interface AppSyncEvent {
  arguments: InvitationArgs;
  identity?: AppSyncIdentity;
}

export const handler = async (event: AppSyncEvent): Promise<string> => {
  try {
    const { recipientEmail, inviteMessage, invitationId, inviterName: argInviterName } = event.arguments;

    // Get sender information from the JWT claims
    let senderEmail = 'noreply@example.com';
    let senderName = argInviterName || 'Your friend';

    if (event.identity && 'claims' in event.identity) {
      const claims = event.identity.claims as any;
      senderEmail = claims?.email || 'noreply@example.com';
      // Use passed inviterName if provided, otherwise derive from claims
      if (!argInviterName) {
        senderName = claims?.name ||
                     claims?.given_name ||
                     claims?.['cognito:username'] ||
                     claims?.email ||
                     'Your friend';
      }
    }

    if (!recipientEmail) {
      throw new Error('recipientEmail is required');
    }

    const appUrl = process.env.APP_URL || 'http://localhost:5173';

    // Build accept link — uses invitation ID if available, falls back to sign-in page
    const acceptLink = invitationId
      ? `${appUrl}/invitation/accept?id=${invitationId}`
      : appUrl;

    const signUpLink = invitationId
      ? `${appUrl}/modern-auth/sign-up?invitationId=${invitationId}`
      : `${appUrl}/modern-auth/sign-up`;

    const signInLink = invitationId
      ? `${appUrl}/modern-auth/sign-in?invitationId=${invitationId}`
      : `${appUrl}/modern-auth/sign-in`;

    const params = {
      Source: process.env.SES_FROM_EMAIL || 'sakthimari@gmail.com',
      Destination: {
        ToAddresses: [recipientEmail],
      },
      Message: {
        Subject: {
          Data: `${senderName} invited you to connect`,
          Charset: 'UTF-8',
        },
        Body: {
          Html: {
            Data: `
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8">
                <style>
                  body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
                  .container { max-width: 600px; margin: 40px auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
                  .header { background: linear-gradient(135deg, #007bff 0%, #0056b3 100%); color: white; padding: 30px; text-align: center; }
                  .header h1 { margin: 0 0 10px 0; font-size: 24px; }
                  .content { padding: 30px; }
                  .message-box { background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #007bff; margin: 20px 0; font-style: italic; color: #333; }
                  .btn { display: inline-block; padding: 14px 32px; margin: 8px; text-decoration: none; border-radius: 6px; font-weight: bold; color: white !important; font-size: 15px; }
                  .btn-signup { background: #28a745; }
                  .btn-signin { background: #007bff; }
                  .btn-group { text-align: center; margin: 24px 0; }
                  .footer { text-align: center; color: #888; font-size: 13px; padding: 20px; border-top: 1px solid #eee; }
                </style>
              </head>
              <body>
                <div class="container">
                  <div class="header">
                    <h1>You've Been Invited!</h1>
                    <p style="margin:0; opacity:0.9"><strong>${senderName}</strong> wants to connect with you</p>
                  </div>
                  <div class="content">
                    <p>Hi there,</p>
                    <p><strong>${senderName}</strong> has sent you an invitation to connect on our social network.</p>
                    ${inviteMessage ? `<div class="message-box">"${inviteMessage}"</div>` : ''}
                    <p>Click a button below to get started:</p>
                    <div class="btn-group">
                      <a href="${signUpLink}" class="btn btn-signup">Create Account &amp; Connect</a>
                      <a href="${signInLink}" class="btn btn-signin">Sign In &amp; Accept</a>
                    </div>
                    <p style="color:#888; font-size:13px; text-align:center">
                      Or visit: <a href="${acceptLink}">${acceptLink}</a>
                    </p>
                  </div>
                  <div class="footer">
                    <p>This invitation was sent by ${senderName} (${senderEmail}).</p>
                    <p>If you don't want to receive invitations, you can safely ignore this email.</p>
                  </div>
                </div>
              </body>
              </html>
            `,
            Charset: 'UTF-8',
          },
          Text: {
            Data: `
${senderName} has invited you to connect!

${inviteMessage ? `Personal message: "${inviteMessage}"\n` : ''}
Create a new account: ${signUpLink}
Already have an account? Sign in: ${signInLink}

Connect with friends and discover new content!
            `,
            Charset: 'UTF-8',
          },
        },
      },
    };

    console.log('Sending invitation email from:', process.env.SES_FROM_EMAIL, 'to:', recipientEmail);

    const command = new SendEmailCommand(params);
    const result = await sesClient.send(command);

    console.log('Email sent successfully, MessageId:', result.MessageId);

    return JSON.stringify({
      success: true,
      message: 'Invitation sent successfully',
      messageId: result.MessageId,
    });

  } catch (error: any) {
    console.error('Error sending invitation email:', error?.message, error?.code);

    return JSON.stringify({
      success: false,
      error: 'Failed to send invitation email',
      details: error instanceof Error ? error.message : 'Unknown error',
      errorCode: error?.code || 'UNKNOWN',
    });
  }
};
