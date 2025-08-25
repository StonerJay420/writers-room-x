import { redirect } from 'next/navigation';

export default function RootPage() {
  // Redirect root to the scenes listing; will later point to dashboard
  redirect('/dashboard');
}