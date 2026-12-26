import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions, publishFields, verificationFields, type VerificationStatus } from "./common";
import { linkSchema, trackSchema, type ILink, type ITrack } from "./subSchemas";

export const RELEASE_TYPES = ["single", "ep", "album", "mixtape", "dj_mix"] as const;
export type ReleaseType = (typeof RELEASE_TYPES)[number];

export interface IMusicRelease extends Document {
  title: string;
  slug: string;
  releaseType: ReleaseType;
  releaseDate: Date;
  artists: string[];
  featuredArtists: string[];
  description: string;
  coverArtwork: string;
  tracks: ITrack[];
  streamingLinks: ILink[];
  previewAudioUrl: string;
  musicVideoUrl: string;
  musicVideoYouTubeId: string;
  tags: string[];
  featured: boolean;
  published: boolean;
  publishAt?: Date | null;
  verificationStatus: VerificationStatus;
  sourceUrl: string;
  verificationNote: string;
  createdAt: Date;
  updatedAt: Date;
}

const musicReleaseSchema = new Schema<IMusicRelease>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    releaseType: { type: String, enum: RELEASE_TYPES, default: "single", index: true },
    releaseDate: { type: Date, required: true },
    artists: { type: [String], default: [] },
    featuredArtists: { type: [String], default: [] },
    description: { type: String, default: "", maxlength: 4000 },
    coverArtwork: { type: String, default: "" },
    tracks: { type: [trackSchema], default: [] },
    streamingLinks: { type: [linkSchema], default: [] },
    previewAudioUrl: { type: String, default: "" },
    musicVideoUrl: { type: String, default: "" },
    musicVideoYouTubeId: { type: String, default: "" },
    tags: { type: [String], default: [], index: true },
    featured: { type: Boolean, default: false, index: true },
    ...publishFields,
    ...verificationFields,
  },
  baseSchemaOptions
);

musicReleaseSchema.index({ published: 1, publishAt: 1, releaseDate: -1 });
musicReleaseSchema.index({ title: "text", artists: "text", featuredArtists: "text" });

export const MusicRelease = model<IMusicRelease>("MusicRelease", musicReleaseSchema);
