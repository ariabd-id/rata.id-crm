export function shortId(id: string, n = 6) {
  if (!id) return '';
  return id.slice(0, n);
}

export function timeHHMM(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
