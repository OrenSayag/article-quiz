import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { useAuthUser } from '@/layouts/authenticated-layout';
import { useProjects } from '@/services/projects';
import { useOnboardingStatus } from '@/services/onboarding';
import { Spinner } from '@/components/ui/spinner';

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const navigate = useNavigate();
  const { user } = useAuthUser();
  const { data: projects = [] } = useProjects();
  const { data: onboarding } = useOnboardingStatus();

  useEffect(() => {
    if (!projects.length || !onboarding) return;

    const hasCollection = onboarding.steps.find((s) => s.key === 'create_collection')?.completed;
    if (!onboarding.dismissed && !hasCollection && !user.isGuest) {
      navigate('/onboarding', { replace: true });
      return;
    }

    const targetProjectId =
      user.defaultProjectId && projects.some((p) => p.id === user.defaultProjectId)
        ? user.defaultProjectId
        : projects[0].id;

    const path = user.lastCollectionId
      ? `/projects/${targetProjectId}/collections/${user.lastCollectionId}`
      : `/projects/${targetProjectId}`;

    navigate(path, { replace: true });
  }, [projects, user.defaultProjectId, user.lastCollectionId, user.isGuest, onboarding, navigate]);

  return (
    <div className="flex min-h-32 items-center justify-center">
      <Spinner className="h-6 w-6" />
    </div>
  );
}
