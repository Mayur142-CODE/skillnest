import Link from 'next/link';
import { LessonForm } from '@/components/LessonForm';
import styles from '@/components/ui.module.css';

export const dynamic = 'force-dynamic';

export default function CreateLessonPage() {
  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Create New Lesson</h1>
          <p className={styles.pageSubtitle}>
            Author educational content and save as a Draft by default or publish immediately.
          </p>
        </div>
        <Link href="/admin/lessons" className={`${styles.btn} ${styles.btnSecondary}`}>
          ← Back to Lessons
        </Link>
      </div>

      <LessonForm mode="create" />
    </div>
  );
}
