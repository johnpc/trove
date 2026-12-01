import { defineStorage } from '@aws-amplify/backend';
import { mailSend } from '../functions/mail-send/resource';

/** A parking lot, not a library: an attachment's bytes land here when a reader
 * asks for one and leave a day later (see backend.ts). Only the mail function
 * ever touches it; readers get a signed link that lasts an hour. */
export const storage = defineStorage({
  name: 'troveAttachments',
  access: (allow) => ({
    'attachments/*': [allow.resource(mailSend).to(['read', 'write'])],
    // What a draft attaches on the way OUT: the writer's own folder (by their
    // Cognito identity), read by the mail function when the message is sent.
    'outgoing/{entity_id}/*': [
      allow.entity('identity').to(['read', 'write', 'delete']),
      // A member of a group signs in on the GROUP's role, which the entity rule
      // does not cover (the seeded test user is an editor); the group's rule does.
      allow.groups(['editors']).to(['read', 'write', 'delete']),
      allow.resource(mailSend).to(['read', 'delete']),
    ],
  }),
});
