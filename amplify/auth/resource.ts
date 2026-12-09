import { defineAuth } from '@aws-amplify/backend';

/**
 * Define and configure your auth resource
 * @see https://docs.amplify.aws/gen2/build-a-backend/auth
 */
export const auth = defineAuth({
  loginWith: {
    email: {
      verificationEmailStyle: 'CODE',
      verificationEmailSubject: 'Confirm your Family Connect account',
      verificationEmailBody: (createCode) => `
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
            .content { padding: 32px 34px; color: #122C3B; text-align: center; }
            .content p { font-size: 15px; line-height: 1.6; color: #334155; }
            .code-box { display: inline-block; background: #F8FAFB; padding: 18px 34px; border-radius: 10px; border: 1px dashed #2F6690; margin: 22px 0; font-size: 32px; font-weight: 700; letter-spacing: 0.3em; color: #122C3B; }
            .divider { height: 1px; background: #E2E8EF; margin: 28px 0; border: none; }
            .footer { text-align: center; color: #64748B; font-size: 12.5px; padding: 22px 30px 28px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <p class="brand">Family Connect</p>
              <h1>Confirm your account</h1>
              <p>You're almost ready to join the family circle</p>
            </div>
            <div class="content">
              <p>Hi there,</p>
              <p>Enter this code to verify your email and finish setting up your Family Connect account:</p>
              <div class="code-box">${createCode()}</div>
              <p style="color:#94A3B8; font-size:12.5px;">This code expires shortly, so enter it soon.</p>
              <hr class="divider" />
              <p style="font-size: 13.5px; color: #64748B; margin: 0;">Stay close, wherever everyone is &mdash; that's what Family Connect is for.</p>
            </div>
            <div class="footer">
              <p style="margin: 0;">If you weren't expecting this, you can safely ignore this email.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    },
  },
});
