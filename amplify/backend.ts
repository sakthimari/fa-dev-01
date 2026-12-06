import { defineBackend } from '@aws-amplify/backend';
import { PolicyStatement, Effect } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { sendInvitation } from './backend/functions/send-invitation/resource';

export const backend = defineBackend({
  auth,
  data,
  storage,
  sendInvitation
});

// Grant the Lambda function permission to send emails via SES
backend.sendInvitation.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    effect: Effect.ALLOW,
    actions: ['ses:SendEmail', 'ses:SendRawEmail'],
    resources: ['*'],
  })
);
