// Redis-backed likes, views, and threaded comments.
const redisConnect = require("./redis");

const likesKey = (blogid) => `blog:${blogid}:likes`;
const viewsKey = (blogid) => `blog:${blogid}:views`;
const dailyViewsKey = (blogid, day) => `blog:${blogid}:views:daily:${day}`;
const commentKey = (uuid) => `comment:${uuid}`;
const commentsKey = () => "comments";
const commentsByBlogKey = (blogid) => `comments:by_blog:${blogid}`;

const asDate = (value) => {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date() : date;
};
const dayKey = (date) => asDate(date).toISOString().slice(0, 10);

async function getLikeState(blogid, userIp) {
  const redis = await redisConnect();
  const [likes, liked] = await Promise.all([
    redis.scard(likesKey(blogid)),
    redis.sismember(likesKey(blogid), userIp),
  ]);
  return { likes, liked: liked === 1 };
}

async function toggleLike(blogid, userIp) {
  const redis = await redisConnect();
  const key = likesKey(blogid);
  const hasLiked = (await redis.sismember(key, userIp)) === 1;
  if (hasLiked) {
    await redis.srem(key, userIp);
  } else {
    await redis.sadd(key, userIp);
  }
  return {
    action: hasLiked ? "unliked" : "liked",
    likes: await redis.scard(key),
    liked: !hasLiked,
  };
}

async function getViewCount(blogid) {
  const redis = await redisConnect();
  return redis.hlen(viewsKey(blogid));
}

async function recordView(blogid, userIp, referrer = null, viewedAt = new Date()) {
  const redis = await redisConnect();
  const date = asDate(viewedAt);
  const key = viewsKey(blogid);
  const dailyKey = dailyViewsKey(blogid, dayKey(date));
  // SADD is atomic: concurrent requests from the same IP/day can only create
  // one history row, even when they arrive at the same time.
  const firstViewToday = await redis.sadd(dailyKey, userIp);
  if (firstViewToday === 1) {
    const id = `redis-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const record = {
      id,
      blogid,
      user_ip: userIp,
      referrer,
      viewed_at: date.toISOString(),
    };
    await redis.hset(key, id, JSON.stringify(record));
  }
  return redis.hlen(key);
}

function parseComment(value) {
  if (!value) return null;
  try {
    const comment = JSON.parse(value);
    return {
      uuid: comment.uuid,
      user: comment.user_name ?? comment.user ?? "anonymous",
      text: comment.text ?? "",
      blog: comment.blog_id ?? comment.blog ?? "",
      pointer: Array.isArray(comment.uppointer)
        ? comment.uppointer
        : Array.isArray(comment.pointer)
          ? comment.pointer
          : [],
      date: comment.date || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function getComments({ blogid, limit } = {}) {
  const redis = await redisConnect();
  const ids = blogid && blogid !== "0"
    ? await redis.smembers(commentsByBlogKey(blogid))
    : await redis.smembers(commentsKey());
  if (!ids.length) return [];

  const pipeline = redis.pipeline();
  ids.forEach((uuid) => pipeline.get(commentKey(uuid)));
  const results = await pipeline.exec();
  const comments = results
    .map(([, raw]) => parseComment(raw))
    .filter(Boolean)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const parsedLimit = Number.parseInt(limit, 10);
  return Number.isFinite(parsedLimit) && parsedLimit >= 0
    ? comments.slice(0, parsedLimit)
    : comments;
}

async function hasComment(uuid) {
  const redis = await redisConnect();
  return (await redis.exists(commentKey(uuid))) === 1;
}

async function addComment({ uuid, user, text, blog, parentid }) {
  const redis = await redisConnect();
  if (await redis.exists(commentKey(uuid))) {
    return { error: "duplicate" };
  }

  const parent = parentid ? parseComment(await redis.get(commentKey(parentid))) : null;
  if (parentid && !parent) return { error: "parent" };

  const date = new Date().toISOString();
  const comment = {
    uuid,
    user_name: user || "anonymous",
    text,
    blog_id: blog,
    uppointer: [],
    date,
    updated_at: date,
  };
  const pipeline = redis.pipeline();
  pipeline.set(commentKey(uuid), JSON.stringify(comment));
  pipeline.sadd(commentsKey(), uuid);
  pipeline.sadd(commentsByBlogKey(blog), uuid);
  if (parent) {
    const parentRecord = JSON.parse(await redis.get(commentKey(parentid)));
    parentRecord.uppointer = Array.isArray(parentRecord.uppointer)
      ? parentRecord.uppointer
      : [];
    if (!parentRecord.uppointer.includes(uuid)) parentRecord.uppointer.push(uuid);
    parentRecord.updated_at = date;
    pipeline.set(commentKey(parentid), JSON.stringify(parentRecord));
  }
  await pipeline.exec();
  return {
    uuid,
    user: comment.user_name,
    text: comment.text,
    blog: comment.blog_id,
    pointer: comment.uppointer,
    date,
  };
}

module.exports = {
  likesKey,
  viewsKey,
  dailyViewsKey,
  commentKey,
  commentsKey,
  commentsByBlogKey,
  getLikeState,
  toggleLike,
  getViewCount,
  recordView,
  getComments,
  hasComment,
  addComment,
};
