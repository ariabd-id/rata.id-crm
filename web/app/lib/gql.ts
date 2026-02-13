export const GQL_URL =
  process.env.NEXT_PUBLIC_GQL_URL || 'http://localhost:3000/graphql';

export async function gql<T>(
  query: string,
  variables?: Record<string, any>,
  token?: string | null,
): Promise<T> {
  const res = await fetch(GQL_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
  });

  // Network error
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${res.statusText} :: ${text}`);
  }

  const json = (await res.json()) as { data?: T; errors?: any[] };

  if (json.errors?.length) {
    const msg = json.errors.map((e) => e?.message).join(' | ');
    throw new Error(msg || 'GraphQL error');
  }

  if (!json.data) throw new Error('No data returned from GraphQL');
  return json.data;
}
