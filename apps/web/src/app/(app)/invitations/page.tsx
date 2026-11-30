import { serverGet } from '@/shared/api/server-api';
import type { InvitationDto } from '@gastos/shared';
import { InvitationsView } from '@/features/invitations/components/InvitationsView';

export default async function InvitationsPage() {
  const [received, sent] = await Promise.all([
    serverGet<InvitationDto[]>('/invitations?box=received'),
    serverGet<InvitationDto[]>('/invitations?box=sent'),
  ]);

  return <InvitationsView received={received} sent={sent} />;
}
