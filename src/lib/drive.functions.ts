/**
 * Google Drive backup server functions.
 *
 * The project owner's Google Drive connection is linked in Lovable; the app
 * calls the Drive API through the connector gateway. Backup content is created
 * in the browser (all data lives in localStorage) and sent here for upload;
 * restores are downloaded here and validated/applied in the browser.
 */
import { createServerFn } from "@tanstack/react-start";
import { DRIVE_FOLDER_NAME, driveBackupFileName, type DriveBackupFile } from "./drive";

const GATEWAY = "https://connector-gateway.lovable.dev/google_drive";

function gatewayHeaders(): Record<string, string> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const driveKey = process.env["GOOGLE_DRIVE_API_KEY"];
  if (!lovableKey || !driveKey) {
    throw new Error(
      "Google Drive isn't linked to this app yet. Link it in Lovable, then try again.",
    );
  }
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": driveKey,
  };
}

async function driveFetch(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${GATEWAY}${path}`, {
    ...init,
    headers: { ...gatewayHeaders(), ...(init?.headers as Record<string, string> | undefined) },
  });
  return res;
}

async function assertOk(res: Response, action: string): Promise<void> {
  if (!res.ok) {
    const body = await res.text();
    console.error(`Drive ${action} failed [${res.status}]: ${body}`);
    throw new Error(`Google Drive ${action} failed (${res.status}).`);
  }
}

/** Find the backup folder, creating it on first use. */
async function ensureFolder(): Promise<string> {
  const q = encodeURIComponent(
    `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
  );
  const list = await driveFetch(`/drive/v3/files?q=${q}&fields=files(id,name)`);
  await assertOk(list, "lookup");
  const data = (await list.json()) as { files?: { id: string }[] };
  if (data.files?.[0]) return data.files[0].id;

  const create = await driveFetch("/drive/v3/files", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });
  await assertOk(create, "folder creation");
  const folder = (await create.json()) as { id: string };
  return folder.id;
}

export const getDriveStatus = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const res = await driveFetch("/drive/v3/about?fields=user");
    await assertOk(res, "connection check");
    const data = (await res.json()) as { user?: { emailAddress?: string; displayName?: string } };
    return {
      connected: true,
      email: data.user?.emailAddress ?? null,
      name: data.user?.displayName ?? null,
    };
  } catch (err) {
    return {
      connected: false,
      email: null,
      name: null,
      reason: err instanceof Error ? err.message : "Unavailable",
    };
  }
});

export const uploadDriveBackup = createServerFn({ method: "POST" })
  .inputValidator((data: { content: string }) => {
    if (!data || typeof data.content !== "string" || data.content.length < 2) {
      throw new Error("Backup content is missing.");
    }
    return data;
  })
  .handler(async ({ data }) => {
    const folderId = await ensureFolder();
    const name = driveBackupFileName();

    const boundary = `pft_${crypto.randomUUID()}`;
    const metadata = { name, parents: [folderId] };
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\nContent-Type: application/json\r\n\r\n` +
      `${data.content}\r\n--${boundary}--`;

    const res = await driveFetch(
      "/upload/drive/v3/files?uploadType=multipart&fields=id,name,createdTime",
      {
        method: "POST",
        headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
        body,
      },
    );
    await assertOk(res, "upload");
    const file = (await res.json()) as DriveBackupFile;
    return { id: file.id, name: file.name, createdTime: file.createdTime };
  });

export const listDriveBackups = createServerFn({ method: "GET" }).handler(async () => {
  const q = encodeURIComponent(
    `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
  );
  const folderRes = await driveFetch(`/drive/v3/files?q=${q}&fields=files(id)`);
  await assertOk(folderRes, "lookup");
  const folderData = (await folderRes.json()) as { files?: { id: string }[] };
  const folderId = folderData.files?.[0]?.id;
  if (!folderId) return { backups: [] as DriveBackupFile[] };

  const filesQ = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const res = await driveFetch(
    `/drive/v3/files?q=${filesQ}&orderBy=createdTime desc&pageSize=50&fields=files(id,name,createdTime,size)`,
  );
  await assertOk(res, "listing");
  const data = (await res.json()) as { files?: DriveBackupFile[] };
  return { backups: data.files ?? [] };
});

export const downloadDriveBackup = createServerFn({ method: "POST" })
  .inputValidator((data: { fileId: string }) => {
    if (!data || typeof data.fileId !== "string" || !data.fileId) {
      throw new Error("No backup selected.");
    }
    return data;
  })
  .handler(async ({ data }) => {
    const res = await driveFetch(
      `/drive/v3/files/${encodeURIComponent(data.fileId)}?alt=media`,
    );
    await assertOk(res, "download");
    const content = await res.text();
    return { content };
  });
