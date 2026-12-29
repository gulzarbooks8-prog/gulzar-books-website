export type UploadPurpose =
  | "book_cover"
  | "book_gallery"
  | "book_sample"
  | "ebook_full"
  | "author_photo"
  | "banner"
  | "post_cover"
  | "payment_evidence"
  | "support_attachment"
  | "profile_avatar"
  | "kyc_document";

export interface UploadRule {
  visibility: "public" | "private";
  maxBytes: number;
  allowedMimes: string[];
  staffOnly: boolean;
}

export const UPLOAD_RULES: Record<UploadPurpose, UploadRule> = {
  book_cover: {
    visibility: "public",
    maxBytes: 8 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
    staffOnly: true,
  },
  book_gallery: {
    visibility: "public",
    maxBytes: 8 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    staffOnly: true,
  },
  book_sample: {
    visibility: "public",
    maxBytes: 25 * 1024 * 1024,
    allowedMimes: ["application/pdf"],
    staffOnly: true,
  },
  ebook_full: {
    visibility: "private",
    maxBytes: 100 * 1024 * 1024,
    allowedMimes: ["application/pdf", "application/epub+zip"],
    staffOnly: true,
  },
  author_photo: {
    visibility: "public",
    maxBytes: 8 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    staffOnly: true,
  },
  banner: {
    visibility: "public",
    maxBytes: 8 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    staffOnly: true,
  },
  post_cover: {
    visibility: "public",
    maxBytes: 8 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    staffOnly: true,
  },
  payment_evidence: {
    visibility: "private",
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    staffOnly: false,
  },
  support_attachment: {
    visibility: "private",
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    staffOnly: false,
  },
  profile_avatar: {
    visibility: "private",
    maxBytes: 5 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    staffOnly: false,
  },
  kyc_document: {
    visibility: "private",
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    staffOnly: false,
  },
};

export function validateMagicBytes(bytes: Uint8Array, mime: string): boolean {
  if (bytes.length < 4) return false;
  if (mime === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === "image/png") {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mime === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  if (mime === "application/pdf") {
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  }
  if (mime === "application/epub+zip") {
    return bytes[0] === 0x50 && bytes[1] === 0x4b; // ZIP header PK
  }
  if (mime === "image/svg+xml") {
    const head = new TextDecoder().decode(bytes.slice(0, 256)).trim().toLowerCase();
    return (head.startsWith("<svg") || head.startsWith("<?xml")) && !head.includes("<script");
  }
  return false;
}
