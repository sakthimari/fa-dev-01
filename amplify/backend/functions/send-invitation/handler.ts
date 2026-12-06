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
          Data: `${senderName} invited you to their family circle on Family Connect`,
          Charset: 'UTF-8',
        },
        Body: {
          Html: {
            Data: `
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <style>
                  body { font-family: -apple-system, 'Segoe UI', Arial, sans-serif; background: #F8FAFB; margin: 0; padding: 0; }
                  .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 24px rgba(18,44,59,0.08); }
                  .header { background: linear-gradient(135deg, #2F6690 0%, #122C3B 100%); color: white; padding: 36px 30px; text-align: center; }
                  .header .brand { font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.85; margin: 0 0 14px 0; }
                  .header h1 { margin: 0 0 8px 0; font-size: 23px; font-weight: 700; }
                  .header p { margin: 0; opacity: 0.9; font-size: 14.5px; }
                  .content { padding: 32px 34px; color: #122C3B; }
                  .content p { font-size: 15px; line-height: 1.6; color: #334155; }
                  .letter-box { background: #F8FAFB; padding: 20px 22px; border-radius: 10px; border-left: 4px solid #2F6690; margin: 22px 0; font-style: italic; color: #122C3B; font-size: 15px; line-height: 1.6; }
                  .btn { display: inline-block; padding: 14px 30px; margin: 8px; text-decoration: none; border-radius: 10px; font-weight: 600; color: white !important; font-size: 14.5px; }
                  .btn-signup { background: #2F6690; }
                  .btn-signin { background: #122C3B; }
                  .btn-group { text-align: center; margin: 26px 0 10px 0; }
                  .divider { height: 1px; background: #E2E8EF; margin: 28px 0; border: none; }
                  .footer { text-align: center; color: #64748B; font-size: 12.5px; padding: 22px 30px 28px; }
                  .footer a { color: #2F6690; }
                </style>
              </head>
              <body>
                <div class="container">
                  <div class="header">
                    <p class="brand">Family Connect</p>
                    <h1>You've been invited to the family circle</h1>
                    <p><strong>${senderName}</strong> would love to stay connected with you here</p>
                  </div>
                  <div class="content">
                    <p>Hi there,</p>
                    <p><strong>${senderName}</strong> is using Family Connect to keep in touch with family &mdash; sharing updates, photos, and life's moments in one private place &mdash; and wants you there too.</p>
                    ${inviteMessage ? `<div class="letter-box">&ldquo;${inviteMessage}&rdquo;<br><span style="font-style: normal; font-weight: 600; display: inline-block; margin-top: 10px;">&mdash; ${senderName}</span></div>` : ''}
                    <p>Join in to see what the family's been up to, and start sharing your own moments too.</p>
                    <div class="btn-group">
                      <a href="${signUpLink}" class="btn btn-signup">Create My Account</a>
                      <a href="${signInLink}" class="btn btn-signin">I Already Have an Account</a>
                    </div>
                    <p style="color:#94A3B8; font-size:12.5px; text-align:center; margin-top: 18px;">
                      Or copy this link: <a href="${acceptLink}" style="color:#2F6690;">${acceptLink}</a>
                    </p>
                    <hr class="divider" />
                    <p style="font-size: 13.5px; color: #64748B; margin: 0;">Stay close, wherever everyone is &mdash; that's what Family Connect is for.</p>
                  </div>
                  <div class="footer">
                    <p style="margin: 0 0 4px 0;">This invitation was sent by ${senderName} (${senderEmail}) via Family Connect.</p>
                    <p style="margin: 0;">If you weren't expecting this, you can safely ignore this email.</p>
                  </div>
                </div>
              </body>
              </html>
            `,
            Charset: 'UTF-8',
          },
          Text: {
            Data: `
FAMILY CONNECT

${senderName} has invited you to their family circle on Family Connect!

${inviteMessage ? `A note from ${senderName}: "${inviteMessage}"\n` : ''}
Family Connect is a private place to share updates, photos, and stay close with family, wherever everyone is.

Create your account: ${signUpLink}
Already have an account? Sign in: ${signInLink}

This invitation was sent by ${senderName} (${senderEmail}).
If you weren't expecting this, you can safely ignore this email.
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
