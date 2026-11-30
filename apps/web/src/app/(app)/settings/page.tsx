import { serverGet } from '@/shared/api/server-api';
import type { UserDto } from '@gastos/shared';
import { SettingsView } from '@/features/users/components/SettingsView';

export default async function SettingsPage() {
  const user = await serverGet<UserDto>('/me');
  return <SettingsView user={user} />;
}
