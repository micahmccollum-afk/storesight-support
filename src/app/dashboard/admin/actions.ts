"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSessionToken } from "@/lib/admin-session";
import {
  addAdminEmailToConfig,
  getAdminEmailsFromConfig,
  getAdminAuth,
  verifyIdTokenAndGetEmail,
} from "@/lib/firebase-admin";

export type AddAdminUserResult = { resetLink?: string; error?: string };

export type ConfirmAdminSessionState = { error?: string };

export async function confirmAdminSession(
  _prevState: ConfirmAdminSessionState | null,
  formData: FormData
): Promise<ConfirmAdminSessionState> {
  const idToken = formData.get("idToken");
  if (!idToken || typeof idToken !== "string" || !idToken.trim()) {
    return { error: "Sign-in required." };
  }

  const email = await verifyIdTokenAndGetEmail(idToken.trim());
  if (!email) {
    return { error: "Invalid or expired sign-in. Please sign in again." };
  }

  let adminEmails: string[];
  try {
    adminEmails = await getAdminEmailsFromConfig();
  } catch (e) {
    console.error("Failed to load admin list:", e);
    return { error: "Could not verify admin access." };
  }

  const normalized = email.trim().toLowerCase();
  const isApproved = adminEmails.some(
    (e) => e.trim().toLowerCase() === normalized
  );
  if (!isApproved) {
    return { error: "You are not an approved admin." };
  }

  const token = createSessionToken(email.trim());
  const cookieStore = await cookies();
  cookieStore.set("admin_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60,
    path: "/",
  });
  revalidatePath("/dashboard/admin");
  redirect("/dashboard/admin");
}

export async function signOutAdmin(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("admin_session");
  revalidatePath("/dashboard/admin");
  redirect("/dashboard");
}

/** Add email to admin list, create Firebase user if missing, return password-reset link when new. */
export async function addAdminUserWithInvite(
  email: string
): Promise<AddAdminUserResult> {
  const trimmed = email?.trim();
  if (!trimmed) return { error: "Email is required." };

  try {
    await addAdminEmailToConfig(trimmed);
  } catch (e) {
    console.error("addAdminEmailToConfig:", e);
    return { error: "Could not add admin to list." };
  }

  const auth = getAdminAuth();
  let userExists = false;
  try {
    await auth.getUserByEmail(trimmed);
    userExists = true;
  } catch {
    // User not found — create and send reset link
  }

  if (userExists) return {};

  const tempPassword = randomBytes(24).toString("base64").replace(/[/+=]/g, "a");
  try {
    await auth.createUser({
      email: trimmed,
      password: tempPassword,
      emailVerified: false,
    });
  } catch (e) {
    console.error("createUser:", e);
    return { error: "Could not create Firebase user. They may already exist." };
  }

  try {
    const resetLink = await auth.generatePasswordResetLink(trimmed);
    return { resetLink };
  } catch (e) {
    console.error("generatePasswordResetLink:", e);
    return { error: "Admin added but could not generate set-password link." };
  }
}
