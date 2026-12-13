import { EditLessonClient } from './EditLessonClient';

export const dynamic = 'force-dynamic';

export default async function EditLessonPage({ params }) {
  const { id } = await params;
  return <EditLessonClient lessonId={id} />;
}
