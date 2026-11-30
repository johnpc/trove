import { defineFunction } from '@aws-amplify/backend';

/** Custom mutation handler: archives every inbox message in one mailbox that
 * arrived before a cutoff. The scheduled sync then mirrors each archive to the
 * provider, exactly as it does for a sweep. */
export const nukeMailbox = defineFunction({
  name: 'nuke-mailbox',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 120,
  memoryMB: 512,
});
