import { ensureSchema, sql } from './_db.js';

// Dijadwalkan Netlify: jalan otomatis 1x sehari (tengah malam UTC).
// Hapus data yang sudah berumur > 30 hari: pesan di inbox + akun temp-mail
// yang sudah kedaluwarsa (tokennya ikut tidak berlaku lagi).
export const config = {
  schedule: '@daily',
};

export default async (req) => {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  await ensureSchema();

  // 1) Hapus pesan inbox yang berumur > 30 hari.
  const messages = await sql`
    DELETE FROM inbox_messages
    WHERE created_at < NOW() - INTERVAL '30 days'
    RETURNING id
  `;

  // 2) Hapus akun temp-mail yang dibuat > 30 hari lalu (token ikut mati).
  const accounts = await sql`
    DELETE FROM temp_mails
    WHERE created_at < NOW() - INTERVAL '30 days'
    RETURNING email_address
  `;

  return new Response(
    JSON.stringify({
      ok: true,
      retention_days: 30,
      deleted_messages: messages.length,
      deleted_accounts: accounts.length,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
