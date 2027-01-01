import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";

export const CLIENT_IP_HEADER = "x-client-ip";
export const ORIGIN_SECRET_HEADER = "x-origin-secret";

type ForwardedRequest = {
  socketAddress?: string;
  forwardedFor?: string;
  proxyHops: number;
  viaCloudFront: boolean;
};

export const resolveClientIp = ({
  socketAddress,
  forwardedFor,
  proxyHops,
  viaCloudFront,
}: ForwardedRequest) => {
  const forwarded = forwardedFor?.split(",").map((entry) => entry.trim()) ?? [];
  const chain = [socketAddress, ...forwarded.reverse()];
  return chain[proxyHops + (viaCloudFront ? 1 : 0)] || socketAddress;
};

export const matchesSecret = (received: string | undefined, secret: string | undefined) => {
  if (!received || !secret) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
};

export const setClientIp: RequestHandler = (req, _res, next) => {
  const ip = resolveClientIp({
    socketAddress: req.socket.remoteAddress,
    forwardedFor: req.get("x-forwarded-for"),
    proxyHops: Number(process.env.PROXY_HOPS ?? 0),
    viaCloudFront: matchesSecret(req.get(ORIGIN_SECRET_HEADER), process.env.ORIGIN_SECRET),
  });
  if (ip) req.headers[CLIENT_IP_HEADER] = ip;
  else delete req.headers[CLIENT_IP_HEADER];
  next();
};
