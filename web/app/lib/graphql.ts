type GqlResult<T> = { data?: T; errors?: Array<{ message: string }> };

export async function gql<T>(
  query: string,
  variables?: Record<string, any>,
  token?: string | null,
) {
  const url =
    process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/graphql';

  // IMPORTANT: jangan kirim cursor=null kalau schema minta String
  const cleanVars =
    variables && typeof variables === 'object'
      ? Object.fromEntries(
          Object.entries(variables).filter(
            ([_, v]) => v !== undefined && v !== null,
          ),
        )
      : undefined;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      query,
      ...(cleanVars ? { variables: cleanVars } : {}),
    }),
  });

  const json = (await res.json()) as GqlResult<T>;

  if (!res.ok || json.errors?.length) {
    const msg =
      json.errors?.map((e) => e.message).join('\n') ||
      `HTTP ${res.status} ${res.statusText}`;
    throw new Error(msg);
  }

  return json.data as T;
}
