import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get('password') !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }
  const supabaseAdmin = getAdminSupabase();
  const [productsRes, feedsRes, ordersRes, logsRes, socialRes] = await Promise.all([
    supabaseAdmin.from('products').select('*').order('created_at', { ascending: false }).limit(5000),
    supabaseAdmin.from('xml_feeds').select('*').order('created_at', { ascending: false }),
    supabaseAdmin.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
    supabaseAdmin.from('agent_logs').select('*').order('created_at', { ascending: false }).limit(30),
    supabaseAdmin.from('social_settings').select('*').eq('id', 1).single(),
  ]);
  return NextResponse.json({
    products: productsRes.data || [],
    feeds: feedsRes.data || [],
    orders: ordersRes.data || [],
    logs: logsRes.data || [],
    socialSettings: socialRes.data || {},
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Hatalı admin şifresi!' }, { status: 401 });
    }
    const supabaseAdmin = getAdminSupabase();

    if (body.action === 'SAVE_SOCIAL') {
      const { error } = await supabaseAdmin.from('social_settings').upsert([{
        id: 1,
        telegram_bot_token: body.telegram_bot_token || null,
        telegram_chat_id: body.telegram_chat_id || null,
        webhook_url: body.webhook_url || null,
        auto_publish_on_approve: Boolean(body.auto_publish_on_approve),
        amazon_tag: body.amazon_tag || null,
        affiliate_prefix: body.affiliate_prefix || null,
        updated_at: new Date().toISOString(),
      }]);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (body.action === 'APPROVE_PRODUCT') {
      const { error } = await supabaseAdmin
        .from('products')
        .update({ approval_status: 'APPROVED', is_active: true })
        .eq('id', body.id);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }
    if (body.action === "APPROVE_BULK") {
      const ids = Array.isArray(body.ids) ? body.ids : [];
      if (ids.length === 0) return NextResponse.json({ error: "Ürün seçilmedi." }, { status: 400 });
      const { error } = await supabaseAdmin
        .from("products")
        .update({ approval_status: "APPROVED", is_active: true })
        .in("id", ids);
      if (error) throw error;
      return NextResponse.json({ success: true, approved: ids.length });
    }

    if (body.action === 'ADD_FEED') {
      const { error } = await supabaseAdmin.from('xml_feeds').upsert([{
        supplier_name: body.supplierName,
        xml_url: body.xmlUrl,
        profit_margin: Number(body.profitMargin || 25),
        is_active: true,
      }], { onConflict: 'xml_url' });
      if (error) throw error;

      const origin = new URL(req.url).origin;
      const syncRes = await fetch(`${origin}/api/cron/sync-xml`, { method: 'POST' });
      const syncData = await syncRes.json();
      return NextResponse.json({ success: true, synced: syncData.synced || 0 });
    }

    if (body.action === 'SYNC_ALL') {
      const origin = new URL(req.url).origin;
      const syncRes = await fetch(`${origin}/api/cron/sync-xml`, { method: 'POST' });
      const syncData = await syncRes.json();
      return NextResponse.json({ success: true, synced: syncData.synced || 0 });
    }

    const { error } = await supabaseAdmin.from('products').insert([{
      title: body.title,
      description: body.description,
      social_caption: body.social_caption || null,
      price: Number(body.price),
      original_price: body.original_price ? Number(body.original_price) : null,
      image_url: body.image_url,
      category: body.category || 'Fırsat',
      product_type: body.product_type,
      affiliate_url: await (async () => {
        if (body.product_type !== 'AFFILIATE' || !body.affiliate_url) return null;
        let finalUrl = String(body.affiliate_url).trim();
        const { data: s } = await supabaseAdmin.from('social_settings').select('amazon_tag, affiliate_prefix').eq('id', 1).single();
        if (s?.amazon_tag && finalUrl.includes("amazon.")) {
          const u = new URL(finalUrl);
          u.searchParams.set("tag", s.amazon_tag.trim());
          finalUrl = u.toString();
        } else if (s?.affiliate_prefix && !finalUrl.startsWith(s.affiliate_prefix.trim())) {
          finalUrl = s.affiliate_prefix.trim() + encodeURIComponent(finalUrl);
        }
        return finalUrl;
      })(),
      stock: body.product_type === 'DROPSHIPPING' ? Number(body.stock || 10) : 999,
      approval_status: 'APPROVED',
      is_active: true,
    }]);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Bir hata oluştu' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const url = new URL(req.url);
    const password = body.password || url.searchParams.get("password");
    const id = body.id || url.searchParams.get("id");
    const ids = Array.isArray(body.ids) ? body.ids : (id ? [id] : []);

    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: "Hatalı admin şifresi!" }, { status: 401 });
    }
    if (ids.length === 0) {
      return NextResponse.json({ error: "Silinecek ürün seçilmedi." }, { status: 400 });
    }

    const supabaseAdmin = getAdminSupabase();
    const { error } = await supabaseAdmin.from("products").delete().in("id", ids);
    if (error) throw error;
    return NextResponse.json({ success: true, deleted: ids.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}