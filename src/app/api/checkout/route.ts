import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const supabaseAdmin = getAdminSupabase();
    const merchantOid = `HF${Date.now()}`;

    const { error } = await supabaseAdmin.from('orders').insert([{
      merchant_oid: merchantOid,
      customer_name: body.customer_name,
      customer_email: body.customer_email,
      customer_phone: body.customer_phone,
      shipping_address: body.shipping_address,
      items: body.items,
      total_amount: Number(body.total_amount),
      status: 'PENDING'
    }]);

    if (error) throw error;

    // PayTR anahtarları eklendiğinde buradan doğrudan PayTR iframe token dönecek
    return NextResponse.json({
      success: true,
      merchant_oid: merchantOid,
      message: 'Siparişiniz oluşturuldu! PayTR sanal POS aktif edildiğinde ödeme ekranına yönlendirileceksiniz.'
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Sipariş oluşturulamadı' }, { status: 500 });
  }
}
