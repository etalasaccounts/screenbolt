import type { SerializedComment } from "./comment-section";

type CommentUser = {
  id: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
};

type RawCommentRow = {
  id: string;
  content: string;
  createdAt: Date;
  user: CommentUser;
};

type RawTopLevelComment = RawCommentRow & { replies: RawCommentRow[] };

export function serializeComments(comments: RawTopLevelComment[]): SerializedComment[] {
  return comments.map((c) => ({
    id: c.id,
    content: c.content,
    createdAt: c.createdAt.toISOString(),
    user: c.user,
    replies: c.replies.map((r) => ({
      id: r.id,
      content: r.content,
      createdAt: r.createdAt.toISOString(),
      user: r.user,
      replies: [],
    })),
  }));
}
