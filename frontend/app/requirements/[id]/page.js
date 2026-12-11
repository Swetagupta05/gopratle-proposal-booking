import { RequirementDossier } from '@/features/requirement-detail/RequirementDossier';

export default async function RequirementDetailPage({ params }) {
  const { id } = await params;
  return <RequirementDossier requirementId={id} />;
}
