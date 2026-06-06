import { getRequestIp } from "./core";

export async function actorForUser(userId?: string | null): Promise<string> {
  if (userId) return `user:${userId}`;
  return `ip:${await getRequestIp()}`;
}

export async function actorForEmail(email: string): Promise<string> {
  const ip = await getRequestIp();
  return `ip:${ip}:email:${email.trim().toLowerCase()}`;
}
