interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

interface FirestoreDocumentResponse {
  name: string;
  fields?: Record<string, FirestoreValue>;
}

interface FirestoreListResponse {
  documents?: FirestoreDocumentResponse[];
  nextPageToken?: string;
}

function decodeValue(val: FirestoreValue): unknown {
  if ("stringValue" in val) return val.stringValue ?? "";
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("nullValue" in val) return null;
  if ("timestampValue" in val) return val.timestampValue ?? "";
  if ("arrayValue" in val) {
    return (val.arrayValue?.values ?? []).map(decodeValue);
  }
  if ("mapValue" in val) {
    return decodeFields(val.mapValue?.fields);
  }
  return undefined;
}

function decodeFields(fields?: Record<string, FirestoreValue>): Record<string, unknown> {
  if (!fields) return {};
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    const decoded = decodeValue(value);
    if (decoded !== undefined) {
      result[key] = decoded;
    }
  }
  return result;
}

function extractDocId(name: string): string {
  const idx = name.lastIndexOf("/");
  return idx >= 0 ? name.slice(idx + 1) : name;
}

function getBaseUrl(): string | null {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) return null;
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
}

export async function fetchFirestoreCollection<T>(
  collectionName: string
): Promise<Array<T & { id: string }> | null> {
  const baseUrl = getBaseUrl();
  if (!baseUrl) return null;

  try {
    const docs: Array<T & { id: string }> = [];
    let pageToken: string | undefined;

    do {
      const url = new URL(`${baseUrl}/${encodeURIComponent(collectionName)}`);
      url.searchParams.set("pageSize", "100");
      if (pageToken) url.searchParams.set("pageToken", pageToken);

      const res = await fetch(url.toString());
      if (res.status === 404) return [];
      if (!res.ok) return null;

      const data = (await res.json()) as FirestoreListResponse;
      for (const doc of data.documents ?? []) {
        docs.push({
          ...(decodeFields(doc.fields) as T),
          id: extractDocId(doc.name),
        });
      }
      pageToken = data.nextPageToken;
    } while (pageToken);

    return docs;
  } catch {
    return null;
  }
}

export async function fetchFirestoreDoc<T>(
  collectionName: string,
  docId: string
): Promise<T | null> {
  const baseUrl = getBaseUrl();
  if (!baseUrl) return null;

  try {
    const url = `${baseUrl}/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`;
    const res = await fetch(url);
    if (!res.ok) return null;

    const data = (await res.json()) as FirestoreDocumentResponse;
    return decodeFields(data.fields) as T;
  } catch {
    return null;
  }
}
