export function trustedSignatureIP(header: string | undefined) {
  if (!header || header.includes(",") || header.length > 45)
    return { ip: "unavailable", source: "unavailable" };
  const ipv4 =
    /^(\d{1,3}\.){3}\d{1,3}$/.test(header) && header.split(".").every((n) => Number(n) <= 255);
  const ipv6 = header.includes(":") && /^[0-9a-f:]+$/i.test(header);
  return ipv4 || ipv6
    ? { ip: header, source: "cf-connecting-ip" }
    : { ip: "unavailable", source: "unavailable" };
}
