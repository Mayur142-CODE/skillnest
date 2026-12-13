import { LearnerDetailClient } from './LearnerDetailClient';

export const dynamic = 'force-dynamic';

export default async function AdminLearnerDetailPage({ params }) {
  const { id } = await params;
  return <LearnerDetailClient learnerId={id} />;
}
