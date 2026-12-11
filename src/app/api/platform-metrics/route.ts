import { NextResponse } from "next/server";
import { handleApiError, InputError, readObject, text } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getPool, tableName } from "@/lib/db";

const platforms = ["instagram", "tiktok", "threads", "youtube"] as const;
const metrics = ["followers", "tayangan"] as const;

function validatePlatform(value: string) {
  const platform = platforms.find((candidate) => candidate === value.toLowerCase());
  if (!platform) throw new InputError("Platform tidak valid.");
  return platform;
}

function validateMetric(value: string) {
  const metric = metrics.find((candidate) => candidate === value);
  if (!metric) throw new InputError("Jenis angka tidak valid.");
  return metric;
}

function validateMonth(value: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new InputError("Bulan metrik harus menggunakan format YYYY-MM.");
  }
  return value;
}

function validateAmount(value: unknown) {
  const amount = typeof value === "number"
    ? value
    : typeof value === "string" && /^\d+$/.test(value)
      ? Number(value)
      : NaN;
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 2_147_483_647) {
    throw new InputError("Angka tambahan harus berupa bilangan bulat positif.");
  }
  return amount;
}

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const month = validateMonth(new URL(request.url).searchParams.get("month") ?? "");
    const result = await getPool().query(
      `SELECT platform, followers::text AS followers, tayangan::text AS tayangan
       FROM ${tableName("platform_metric_monthly_totals")}
       WHERE user_id = $1 AND target_month = $2
       ORDER BY platform ASC`,
      [user.id, month],
    );
    return NextResponse.json({ status: "success", data: { month, totals: result.rows } });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const body = await readObject(request);
    const month = validateMonth(text(body, "month", { required: true }));
    const platform = validatePlatform(text(body, "platform", { required: true }));
    const metric = validateMetric(text(body, "metric", { required: true }));
    const amount = validateAmount(body.amount);
    const followerIncrement = metric === "followers" ? amount : 0;
    const viewIncrement = metric === "tayangan" ? amount : 0;
    const result = await getPool().query(
      `INSERT INTO ${tableName("platform_metric_monthly_totals")} AS totals (user_id, target_month, platform, followers, tayangan)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, target_month, platform)
       DO UPDATE SET
         followers = totals.followers + EXCLUDED.followers,
         tayangan = totals.tayangan + EXCLUDED.tayangan
       RETURNING target_month AS month, platform, followers::text AS followers, tayangan::text AS tayangan`,
      [user.id, month, platform, followerIncrement, viewIncrement],
    );
    return NextResponse.json({
      status: "success",
      message: "Angka tambahan berhasil disimpan.",
      data: result.rows[0],
    });
  } catch (error) {
    return handleApiError(error);
  }
}
