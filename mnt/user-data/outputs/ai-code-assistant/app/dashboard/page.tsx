// app/dashboard/page.tsx — Server Component
import { createClient } from '@/lib/supabase/server';
import ChatInterface from '@/components/ChatInterface';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch existing sessions for sidebar
  const { data: sessions } = await supabase
    .from('chat_sessions')
    .select('*')
    .eq('user_id', user!.id)
    .order('updated_at', { ascending: false })
    .limit(20);

  return (
    <ChatInterface
      user={{ id: user!.id, email: user!.email!, name: user!.user_metadata?.full_name }}
      initialSessions={sessions || []}
    />
  );
}
