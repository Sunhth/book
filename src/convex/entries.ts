import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createEntry = mutation({
  args: {
    mood: v.string(),
    intensity: v.number(),
    note: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    await ctx.db.insert("mood_entries", {
      userId,
      mood: args.mood,
      intensity: args.intensity,
      note: args.note,
      tags: args.tags,
    });
  },
});

export const getEntries = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("mood_entries")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
  },
});

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    // Get last 7 days of entries for a simple chart
    // Note: For a real production app with lots of data, we'd want to aggregate more efficiently
    // or use a separate stats table updated via mutation/cron.
    // For this scale, fetching recent entries is fine.
    const entries = await ctx.db
      .query("mood_entries")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(100);

    return entries;
  },
});