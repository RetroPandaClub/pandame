import { REPLICA_HOST } from '$lib/constants/app.constants';
import { isDev } from '$lib/env/app.env';
import { AgentManager } from '@dfinity/utils';
import type { HttpAgent, Identity } from '@icp-sdk/core/agent';

// One agent per principal, so the root key (in dev) is not fetched on every canister call.
const agents = AgentManager.create({ fetchRootKey: isDev(), host: REPLICA_HOST });

// The manager keeps the identity a principal first came with. After a new
// sign-in that one holds an expired delegation, so the agent takes the current one.
export const getAgent = async ({ identity }: { identity: Identity }): Promise<HttpAgent> => {
	const agent = await agents.getAgent({ identity });
	agent.replaceIdentity(identity);

	return agent;
};
