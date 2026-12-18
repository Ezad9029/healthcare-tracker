export async function allPages<T>(path: string, signal?: AbortSignal) {
  const records: T[] = [];
  let page = 1;
  while (true) {
    const response = await fetch(path + "?limit=50&page=" + page, { signal });
    if (!response.ok) throw new Error("Could not load records");
    const { data, pagination } = await response.json();
    records.push(...data);
    if (page >= pagination.totalPages) return records;
    page++;
  }
}
export function matches(query: string, ...fields: (string | null)[]) {
  return fields.some((field) => field?.toLowerCase().includes(query));
}
