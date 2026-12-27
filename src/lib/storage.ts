import { createReadStream } from "fs";
import { mkdir, stat, writeFile } from "fs/promises";
import path from "path";

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "beee-uploads";
  if (url && serviceKey) {
    return { url, serviceKey, bucket };
  }
  return null;
}

export function isRemoteStorageEnabled(): boolean {
  return getSupabaseConfig() !== null;
}

function buildSupabaseAuthHeaders(serviceKey: string): Record<string, string> {
  const headers: Record<string, string> = { apikey: serviceKey };
  // Legacy service_role keys are JWTs (start with "eyJ") and use Bearer auth;
  // new sb_secret_ keys authenticate via the apikey header only.
  if (serviceKey.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }
  return headers;
}

export async function putStoredObject(params: {
  storageName: string;
  body: Buffer;
  contentType: string;
}): Promise<void> {
  const supa = getSupabaseConfig();
  if (supa) {
    const endpoint = `${supa.url}/storage/v1/object/${encodeURIComponent(supa.bucket)}/${encodeURIComponent(params.storageName)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        ...buildSupabaseAuthHeaders(supa.serviceKey),
        "Content-Type": params.contentType,
        "x-upsert": "true",
      },
      body: new Uint8Array(params.body),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Supabase upload failed (${res.status}): ${detail}`);
    }
    return;
  }

  await mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_UPLOAD_DIR, params.storageName), params.body);
}

export interface StoredObjectResponse {
  stream: ReadableStream<Uint8Array>;
  status: 200 | 206 | 416;
  contentLength?: number;
  contentRange?: string;
}

export async function getStoredObject(params: {
  storageName: string;
  rangeHeader: string | null;
}): Promise<StoredObjectResponse | null> {
  const supa = getSupabaseConfig();
  if (supa) {
    const endpoint = `${supa.url}/storage/v1/object/${encodeURIComponent(supa.bucket)}/${encodeURIComponent(params.storageName)}`;
    const headers: Record<string, string> = buildSupabaseAuthHeaders(supa.serviceKey);
    if (params.rangeHeader) {
      headers.Range = params.rangeHeader;
    }

    const res = await fetch(endpoint, { headers });
    if (res.status === 404) return null;
    if (res.status === 416) {
      return {
        stream: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.close();
          },
        }),
        status: 416,
        contentRange: res.headers.get("content-range") ?? undefined,
      };
    }
    if (!res.ok || !res.body) {
      throw new Error(`Supabase fetch failed (${res.status})`);
    }

    const lenHeader = res.headers.get("content-length");
    return {
      stream: res.body,
      status: res.status === 206 ? 206 : 200,
      contentLength: lenHeader ? Number(lenHeader) : undefined,
      contentRange: res.headers.get("content-range") ?? undefined,
    };
  }

  const filePath = path.join(LOCAL_UPLOAD_DIR, params.storageName);
  let fileStat;
  try {
    fileStat = await stat(filePath);
  } catch {
    return null;
  }

  const totalSize = fileStat.size;
  const { rangeHeader } = params;

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
    const start = parseInt(startStr, 10);
    const end = endStr ? parseInt(endStr, 10) : totalSize - 1;

    if (
      Number.isNaN(start) ||
      Number.isNaN(end) ||
      start < 0 ||
      end >= totalSize ||
      start > end
    ) {
      return {
        stream: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.close();
          },
        }),
        status: 416,
        contentRange: `bytes */${totalSize}`,
      };
    }

    const chunkSize = end - start + 1;
    const nodeStream = createReadStream(filePath, { start, end });
    const webStream = new ReadableStream<Uint8Array>({
      start(controller) {
        nodeStream.on("data", (chunk) => controller.enqueue(chunk as Uint8Array));
        nodeStream.on("end", () => controller.close());
        nodeStream.on("error", (err) => controller.error(err));
      },
      cancel() {
        nodeStream.destroy();
      },
    });

    return {
      stream: webStream,
      status: 206,
      contentLength: chunkSize,
      contentRange: `bytes ${start}-${end}/${totalSize}`,
    };
  }

  const nodeStream = createReadStream(filePath);
  const webStream = new ReadableStream<Uint8Array>({
    start(controller) {
      nodeStream.on("data", (chunk) => controller.enqueue(chunk as Uint8Array));
      nodeStream.on("end", () => controller.close());
      nodeStream.on("error", (err) => controller.error(err));
    },
    cancel() {
      nodeStream.destroy();
    },
  });

  return {
    stream: webStream,
    status: 200,
    contentLength: totalSize,
  };
}
