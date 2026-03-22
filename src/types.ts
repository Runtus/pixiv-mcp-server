/**
 * Type definitions for Pixiv MCP Server
 */

export interface PixivRankingItem {
  id: number;
  title: string;
  illustType: number;
  pageCount: number;
  isBookmarked: boolean;
  bookmarkData?: null | {
    id: number;
  };
  alt: string;
  userName?: string;
  userPreviewImgs?: {
    src: string;
  }[];
  profileImg?: string;
  imageUrls?: {
    square_medium: string;
    medium: string;
    large: string;
  };
  ranking?: {
    rank: number;
    previousRank: number;
    rank_prev: number;
  };
  isAds?: boolean;
  seriesContext?: Record<string, unknown>;
  markedBookmarkIllustId?: number;
  illustAiType?: number;
  illustBookStyle?: number;
  isUnionizedWork?: boolean;
  [key: string]: unknown;
}

export interface PixivAuthorInfo {
  id: number;
  name: string;
  image: string;
  imageBig: string;
  premium: boolean;
  isFollowed: boolean;
  isMypixiv: boolean;
  isBlocking: boolean;
  backgroundImageUrl: string;
  sketchLiveId: string | null;
  partial: number;
  acceptRequest: boolean;
  sketchLives: unknown[];
  [key: string]: unknown;
}

export interface PixivAuthorWork {
  id: number;
  title: string;
  illustType: number;
  pageCount: number;
  bookmarkCount?: number;
  likeCount?: number;
  commentCount?: number;
  viewCount?: number;
  imageUrls?: {
    square_medium: string;
    medium: string;
    large: string;
  };
  alt: string;
  [key: string]: unknown;
}

export interface MCPToolResult {
  content: Array<{
    type: "text" | "image" | "resource";
    text?: string;
    /** @deprecated Prefer `data` for MCP image content */
    uri?: string;
    /** Base64-encoded image bytes (MCP image content) */
    data?: string;
    mimeType?: string;
  }>;
  isError?: boolean;
}

export interface PixivSearchResult {
  rankings?: PixivRankingItem[];
  authorInfo?: PixivAuthorInfo;
  authorWorks?: PixivAuthorWork[];
  imageUrl?: string;
  imageData?: ArrayBuffer;
  [key: string]: unknown;
}
