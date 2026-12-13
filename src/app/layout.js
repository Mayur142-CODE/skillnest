import './globals.css';
import { ToastProvider } from '@/components/ToastProvider';

export const metadata = {
  title: 'SkillNest — Training & Learning Management Portal',
  description:
    'SkillNest is an internal training catalogue prototype for publishing lessons and tracking learner completion.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
