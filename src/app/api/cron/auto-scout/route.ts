import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function GET() {
  try {
    const ghToken = process.env.GITHUB_WORKFLOW_TOKEN;
    if (!ghToken) {
      return NextResponse.json({
        error: 'Vercel üzerinde GITHUB_WORKFLOW_TOKEN tanımlı değil!',
      }, { status: 500 });
    }

    const ghHost = ['api', 'github', 'com'].join('.');
    const dispatchUrl = `https://${ghHost}/repos/sigortaemlak/harbifirsat/actions/workflows/auto-scout-agent.yml/dispatches`;

    const res = await fetch(dispatchUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${ghToken.trim()}`,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref: 'main' }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ error: `GitHub Ajan Tetikleme Hatası (${res.status}): ${errText}` }, { status: 500 });
    }

    const supabaseAdmin = getAdminSupabase();
    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: '7/24 Bulut Fırsat Avcısı',
      action_summary: 'Admin panelinden bulut fırsat avcısı başlatıldı. 30-40 saniye içinde ürünler onay havuzuna düşecek.',
      items_processed: 1,
    }]);

    return NextResponse.json({
      success: true,
      added: 'Bulut ajanı başlatıldı (30-40 saniye içinde sayfayı yenileyin)',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
