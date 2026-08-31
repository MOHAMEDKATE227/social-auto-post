// Client API léger: wrapper autour de fetch qui gère JSON + erreurs.
// Toutes les routes API utilisent des chemins relatifs (requis par la gateway).

export async function api<T = any>(
  path: string,
  options?: RequestInit & { json?: any }
): Promise<T> {
  const { json, headers, ...rest } = options || {};
  const res = await fetch(path, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(headers as Record<string, string>),
    },
    body: json !== undefined ? JSON.stringify(json) : (rest as any).body,
    credentials: "include",
  });
  const text = await res.text();
  const data = text ? (safeParse(text) as any) : null;
  if (!res.ok) {
    const msg =
      (data && (data.error || data.message)) ||
      `Erreur ${res.status} sur ${path}`;
    throw new Error(msg);
  }
  return data as T;
}

function safeParse(t: string) {
  try {
    return JSON.parse(t);
  } catch {
    return t;
  }
}
