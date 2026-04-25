import type { PoolClient } from 'pg';

export function toYYYYMMDD(date: Date): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .replace(/\. /g, '')
    .replace('.', '');
}

export function formatLotNumber(itemCode: string, date: Date, seq: number): string {
  const yyyymmdd = toYYYYMMDD(date);
  const pad = String(seq).padStart(3, '0');
  return `KK-${yyyymmdd}-${itemCode.toUpperCase()}-${pad}`;
}

export async function generateLotNumber(
  client: PoolClient,
  opts: { itemCode: string; date?: Date }
): Promise<string> {
  const date = opts.date ?? new Date();
  const yyyymmdd = toYYYYMMDD(date);
  const dateStr = `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;

  const result = await client.query<{ cnt: string }>(
    `SELECT COUNT(*) AS cnt
     FROM receiving_items ri
     JOIN receiving r ON r.receiving_id = ri.receiving_id
     JOIN items i ON i.item_id = ri.item_id
     WHERE i.item_code = $1
       AND DATE(r.created_at AT TIME ZONE 'Asia/Seoul') = $2::date`,
    [opts.itemCode.toUpperCase(), dateStr]
  );

  const seq = parseInt(result.rows[0].cnt, 10) + 1;
  return formatLotNumber(opts.itemCode, date, seq);
}
