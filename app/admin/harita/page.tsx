import { PageHeader } from '@/components/ui';
import { DispatchPanel } from '@/components/admin/dispatch-panel';

export const dynamic = 'force-dynamic';

export default function MapPage() {
  return (
    <div>
      <PageHeader
        title="Canlı Harita"
        description="Ekibin anlık konumu, açık işler ve tek tıkla atama"
      />
      <DispatchPanel mapHeight="h-[calc(100vh-190px)]" />
    </div>
  );
}
