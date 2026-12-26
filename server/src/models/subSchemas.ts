import { Schema } from "mongoose";

export interface ITrack {
  title: string;
  featuredArtists: string[];
  duration?: string;
}

export interface ILink {
  platform: string;
  label?: string;
  url: string;
}

export const trackSchema = new Schema<ITrack>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    featuredArtists: { type: [String], default: [] },
    duration: { type: String, default: "" },
  },
  { _id: false }
);

export const linkSchema = new Schema<ILink>(
  {
    platform: { type: String, default: "other", trim: true },
    label: { type: String, default: "", trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);
