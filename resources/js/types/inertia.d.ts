import type { AgentInstallCommands, SharedProps, Toast } from '@/types';

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: SharedProps;
        flashDataType: {
            toast?: Toast;
            /** Values shown once, never kept in the history. */
            apiToken?: string;
            agentToken?: AgentInstallCommands;
            invitationUrl?: string;
        };
    }
}
