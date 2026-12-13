import { LessonDetailClient } from './LessonDetailClient';

export const dynamic = 'force-dynamic';

export default async function LearnerLessonDetailPage({ params }) {
  const { id } = await params;
  return <LessonDetailClient lessonId={id} />;
}
