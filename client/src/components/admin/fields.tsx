import { AlertCircle, ArrowDown, ArrowUp, Plus, Upload, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { errorMessage } from "../../lib/api";
import { STREAMING_PLATFORMS, type Option } from "../../lib/constants";
import { cx } from "../../lib/format";
import { uploadImage } from "../../services/admin";
import type { LinkItem, Track } from "../../types";
import { Spinner } from "../Feedback";
import { SmartImage } from "../SmartImage";

export type AdminFieldType =
  | "text"
  | "textarea"
  | "url"
  | "email"
  | "password"
  | "number"
  | "date"
  | "checkbox"
  | "select"
  | "tags"
  | "links"
  | "tracks"
  | "image";

export interface AdminFieldDef {
  name: string;
  label: string;
  type: AdminFieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: Option[];
  rows?: number;
  /** Optional default used when creating a new record (selects, numbers, checkboxes). */
  defaultValue?: unknown;
  /** Optional group heading used by admin forms to organise long forms. */
  section?: string;
  /** Force the field to span both columns of the form grid. */
  full?: boolean;
  min?: number;
  max?: number;
  step?: number;
}

export type TrackRowValue = Track & { _key: string };
export type LinkRowValue = LinkItem & { _key?: string };

export function newRowKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `row-${Math.random().toString(36).slice(2, 10)}`;
}

const FULL_WIDTH_TYPES: AdminFieldType[] = ["textarea", "tags", "links", "tracks", "image"];

interface AdminFieldProps {
  def: AdminFieldDef;
  value: unknown;
  error?: string;
  onChange: (name: string, value: unknown) => void;
  idPrefix?: string;
}

/** Generic controlled field renderer driven by an AdminFieldDef. Used by resource forms, settings and accounts. */
export function AdminField({ def, value, error, onChange, idPrefix = "af" }: AdminFieldProps) {
  const id = `${idPrefix}-${def.name}`;
  const describedBy = error ? `${id}-error` : def.help ? `${id}-help` : undefined;
  const errorNode = error ? (
    <p className="field__error" id={`${id}-error`} role="alert">
      <AlertCircle size={14} aria-hidden="true" /> {error}
    </p>
  ) : null;

  if (def.type === "checkbox") {
    return (
      <div className={cx("af-field", "af-field--checkbox", "field--full", error && "is-invalid")}>
        <label className="af-switch" htmlFor={id}>
          <input
            id={id}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => onChange(def.name, event.target.checked)}
            aria-describedby={describedBy}
          />
          <span className="af-switch__track" aria-hidden="true">
            <span className="af-switch__thumb" />
          </span>
          <span className="af-switch__text">
            <span className="af-switch__label">{def.label}</span>
            {def.help && <span className="af-switch__help">{def.help}</span>}
          </span>
        </label>
        {errorNode}
      </div>
    );
  }

  const str = value === null || value === undefined ? "" : String(value);
  const fullWidth = Boolean(def.full) || FULL_WIDTH_TYPES.includes(def.type);
  const invalid = Boolean(error);

  let control: ReactNode;
  switch (def.type) {
    case "textarea":
      control = (
        <textarea
          id={id}
          className="textarea"
          rows={def.rows ?? 4}
          placeholder={def.placeholder}
          value={str}
          onChange={(event) => onChange(def.name, event.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={def.required}
        />
      );
      break;
    case "select":
      control = (
        <select
          id={id}
          className="select"
          value={str}
          onChange={(event) => onChange(def.name, event.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        >
          {def.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
      break;
    case "number":
      control = (
        <input
          id={id}
          className="input"
          type="number"
          inputMode="numeric"
          value={str}
          min={def.min}
          max={def.max}
          step={def.step ?? 1}
          onChange={(event) => onChange(def.name, event.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        />
      );
      break;
    case "date":
      control = (
        <input
          id={id}
          className="input"
          type="date"
          value={str}
          onChange={(event) => onChange(def.name, event.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={def.required}
        />
      );
      break;
    case "tags":
      control = (
        <ListField
          id={id}
          value={Array.isArray(value) ? (value as string[]) : []}
          rows={def.rows ?? 3}
          placeholder={def.placeholder}
          invalid={invalid}
          describedBy={describedBy}
          onChange={(next) => onChange(def.name, next)}
        />
      );
      break;
    case "links":
      control = (
        <LinksField
          value={Array.isArray(value) ? (value as LinkRowValue[]) : []}
          onChange={(next) => onChange(def.name, next)}
        />
      );
      break;
    case "tracks":
      control = (
        <TracksField
          value={Array.isArray(value) ? (value as TrackRowValue[]) : []}
          onChange={(next) => onChange(def.name, next)}
        />
      );
      break;
    case "image":
      control = (
        <ImageField
          id={id}
          label={def.label}
          value={str}
          describedBy={describedBy}
          onChange={(next) => onChange(def.name, next)}
        />
      );
      break;
    default: {
      const inputType = def.type === "url" ? "url" : def.type === "email" ? "email" : def.type === "password" ? "password" : "text";
      control = (
        <input
          id={id}
          className="input"
          type={inputType}
          value={str}
          placeholder={def.placeholder}
          autoComplete={def.type === "password" ? "new-password" : undefined}
          onChange={(event) => onChange(def.name, event.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={def.required}
        />
      );
    }
  }

  return (
    <div className={cx("field", "af-field", error && "is-invalid", fullWidth && "field--full")}>
      <label className="field__label" htmlFor={id}>
        {def.label}
        {def.required ? (
          <span className="field__req" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="field__optional">optional</span>
        )}
      </label>
      {control}
      {def.help && !error && (
        <p className="field__hint" id={`${id}-help`}>
          {def.help}
        </p>
      )}
      {errorNode}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  One-entry-per-line list                                                   */
/* -------------------------------------------------------------------------- */

interface ListFieldProps {
  id: string;
  value: string[];
  rows: number;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  onChange: (next: string[]) => void;
}

function ListField({ id, value, rows, placeholder, invalid, describedBy, onChange }: ListFieldProps) {
  const [draft, setDraft] = useState(() => value.join("\n"));

  const handle = (text: string) => {
    setDraft(text);
    onChange(
      text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    );
  };

  return (
    <div className="af-list">
      <textarea
        id={id}
        className="textarea textarea--compact"
        rows={rows}
        value={draft}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(event) => handle(event.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
      <span className="af-list__hint">
        One entry per line · {value.length} {value.length === 1 ? "entry" : "entries"}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Streaming / external links                                                */
/* -------------------------------------------------------------------------- */

function moveItem<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function LinksField({ value, onChange }: { value: LinkRowValue[]; onChange: (next: LinkRowValue[]) => void }) {
  const rows = value;
  const update = (index: number, patch: Partial<LinkRowValue>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const add = () => onChange([...rows, { platform: "spotify", label: "", url: "" }]);
  const remove = (index: number) => onChange(rows.filter((_, i) => i !== index));

  return (
    <div className="af-rows">
      {rows.length === 0 && <p className="af-rows__empty">No links yet — add the first one below.</p>}
      {rows.map((row, index) => (
        <div className="af-link-row" key={index}>
          <select
            className="select select--sm"
            value={row.platform || "other"}
            onChange={(event) => update(index, { platform: event.target.value })}
            aria-label={`Link ${index + 1} platform`}
          >
            {STREAMING_PLATFORMS.map((platform) => (
              <option key={platform.value} value={platform.value}>
                {platform.label}
              </option>
            ))}
            {row.platform && !STREAMING_PLATFORMS.some((platform) => platform.value === row.platform) && (
              <option value={row.platform}>{row.platform}</option>
            )}
          </select>
          <input
            className="input input--sm"
            type="text"
            value={row.label ?? ""}
            placeholder="Label (e.g. Apple Music)"
            onChange={(event) => update(index, { label: event.target.value })}
            aria-label={`Link ${index + 1} label`}
          />
          <input
            className="input input--sm"
            type="url"
            value={row.url}
            placeholder="https://…"
            onChange={(event) => update(index, { url: event.target.value })}
            aria-label={`Link ${index + 1} URL`}
          />
          <div className="af-row-actions">
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              onClick={() => onChange(moveItem(rows, index, -1))}
              disabled={index === 0}
              aria-label={`Move link ${index + 1} up`}
            >
              <ArrowUp size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              onClick={() => onChange(moveItem(rows, index, 1))}
              disabled={index === rows.length - 1}
              aria-label={`Move link ${index + 1} down`}
            >
              <ArrowDown size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--sm icon-btn--danger"
              onClick={() => remove(index)}
              aria-label={`Remove link ${index + 1}`}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn--ghost btn--sm af-rows__add" onClick={add}>
        <Plus size={14} aria-hidden="true" /> Add link
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tracklist                                                                 */
/* -------------------------------------------------------------------------- */

function TrackEditorRow({
  track,
  index,
  total,
  onChange,
  onMove,
  onRemove,
}: {
  track: TrackRowValue;
  index: number;
  total: number;
  onChange: (next: TrackRowValue) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
}) {
  const [featuredDraft, setFeaturedDraft] = useState(() => (track.featuredArtists ?? []).join(", "));

  return (
    <div className="af-track-row">
      <span className="af-track-row__num" aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>
      <input
        className="input input--sm"
        type="text"
        value={track.title}
        placeholder="Track title"
        onChange={(event) => onChange({ ...track, title: event.target.value })}
        aria-label={`Track ${index + 1} title`}
      />
      <input
        className="input input--sm"
        type="text"
        value={featuredDraft}
        placeholder="Featured artists (comma separated)"
        onChange={(event) => {
          setFeaturedDraft(event.target.value);
          onChange({
            ...track,
            featuredArtists: event.target.value
              .split(",")
              .map((name) => name.trim())
              .filter(Boolean),
          });
        }}
        aria-label={`Track ${index + 1} featured artists`}
      />
      <input
        className="input input--sm af-track-row__dur"
        type="text"
        value={track.duration ?? ""}
        placeholder="0:00"
        onChange={(event) => onChange({ ...track, duration: event.target.value })}
        aria-label={`Track ${index + 1} duration`}
      />
      <div className="af-row-actions">
        <button
          type="button"
          className="icon-btn icon-btn--sm"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          aria-label={`Move track ${index + 1} up`}
        >
          <ArrowUp size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--sm"
          onClick={() => onMove(1)}
          disabled={index === total - 1}
          aria-label={`Move track ${index + 1} down`}
        >
          <ArrowDown size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--sm icon-btn--danger"
          onClick={onRemove}
          aria-label={`Remove track ${index + 1}`}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function TracksField({ value, onChange }: { value: TrackRowValue[]; onChange: (next: TrackRowValue[]) => void }) {
  const rows = value.map((track, index) => ({ ...track, _key: track._key ?? `legacy-${index}` }));
  const add = () => onChange([...rows, { _key: newRowKey(), title: "", featuredArtists: [], duration: "" }]);

  return (
    <div className="af-rows">
      {rows.length === 0 && <p className="af-rows__empty">No tracks yet — add the first track below.</p>}
      {rows.map((track, index) => (
        <TrackEditorRow
          key={track._key}
          track={track}
          index={index}
          total={rows.length}
          onChange={(next) => onChange(rows.map((row, i) => (i === index ? next : row)))}
          onMove={(delta) => onChange(moveItem(rows, index, delta))}
          onRemove={() => onChange(rows.filter((_, i) => i !== index))}
        />
      ))}
      <button type="button" className="btn btn--ghost btn--sm af-rows__add" onClick={add}>
        <Plus size={14} aria-hidden="true" /> Add track
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Image picker with upload                                                  */
/* -------------------------------------------------------------------------- */

function ImageField({
  id,
  label,
  value,
  describedBy,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  describedBy?: string;
  onChange: (next: string) => void;
}) {
  const { token } = useAuth();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file || !token) return;
    setUploadError(null);
    if (!file.type.startsWith("image/")) {
      setUploadError("Choose an image file (JPG, PNG, WebP, AVIF or GIF).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError("That image is larger than 8 MB.");
      return;
    }
    setUploading(true);
    try {
      const result = await uploadImage(token, file);
      onChange(result.url);
      toast.success("Image uploaded.");
    } catch (err) {
      setUploadError(errorMessage(err, "Upload failed. Please try again."));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="af-image">
      <div className="af-image__preview">
        {value ? (
          <SmartImage src={value} alt="Selected image preview" fallbackLabel={label} />
        ) : (
          <span className="af-image__empty">No image selected</span>
        )}
      </div>
      <div className="af-image__controls">
        <input
          id={id}
          className="input input--sm"
          type="text"
          value={value}
          placeholder="/assets/covers/example.jpg or https://…"
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={describedBy}
        />
        <div className="af-image__actions">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => fileRef.current?.click()}
            disabled={uploading || !token}
          >
            {uploading ? <Spinner size={14} /> : <Upload size={14} aria-hidden="true" />}
            {uploading ? "Uploading…" : "Upload image"}
          </button>
          {value && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange("")}>
              Remove
            </button>
          )}
          <span className="af-image__hint">JPG, PNG, WebP, AVIF or GIF · up to 8 MB</span>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
        {uploadError && (
          <p className="field__error" role="alert">
            <AlertCircle size={14} aria-hidden="true" /> {uploadError}
          </p>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Generic repeatable sub-form rows (facts, paragraphs, sources)             */
/* -------------------------------------------------------------------------- */

export interface PairFieldDef {
  name: string;
  label: string;
  placeholder?: string;
  type?: "text" | "textarea" | "url";
}

export type PairRow = Record<string, string>;

interface PairsFieldProps {
  rows: PairRow[];
  fields: PairFieldDef[];
  addLabel: string;
  emptyLabel: string;
  onChange: (rows: PairRow[]) => void;
}

export function PairsField({ rows, fields, addLabel, emptyLabel, onChange }: PairsFieldProps) {
  const update = (index: number, name: string, value: string) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, [name]: value } : row)));

  const add = () => onChange([...rows, Object.fromEntries(fields.map((field) => [field.name, ""]))]);

  return (
    <div className="af-rows af-pairs">
      {rows.length === 0 && <p className="af-rows__empty">{emptyLabel}</p>}
      {rows.map((row, index) => (
        <div className={cx("af-pairs__row", fields.length === 2 && "af-pairs__row--two")} key={index}>
          {fields.map((field) =>
            field.type === "textarea" ? (
              <div className="field af-pairs__cell af-pairs__cell--full" key={field.name}>
                <label className="field__label" htmlFor={`pair-${index}-${field.name}`}>
                  {field.label}
                </label>
                <textarea
                  id={`pair-${index}-${field.name}`}
                  className="textarea textarea--compact"
                  rows={3}
                  value={row[field.name] ?? ""}
                  placeholder={field.placeholder}
                  onChange={(event) => update(index, field.name, event.target.value)}
                />
              </div>
            ) : (
              <div className="field af-pairs__cell" key={field.name}>
                <label className="field__label" htmlFor={`pair-${index}-${field.name}`}>
                  {field.label}
                </label>
                <input
                  id={`pair-${index}-${field.name}`}
                  className="input input--sm"
                  type={field.type === "url" ? "url" : "text"}
                  value={row[field.name] ?? ""}
                  placeholder={field.placeholder}
                  onChange={(event) => update(index, field.name, event.target.value)}
                />
              </div>
            )
          )}
          <div className="af-row-actions af-pairs__actions">
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              onClick={() => onChange(moveItem(rows, index, -1))}
              disabled={index === 0}
              aria-label={`Move item ${index + 1} up`}
            >
              <ArrowUp size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              onClick={() => onChange(moveItem(rows, index, 1))}
              disabled={index === rows.length - 1}
              aria-label={`Move item ${index + 1} down`}
            >
              <ArrowDown size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--sm icon-btn--danger"
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
              aria-label={`Remove item ${index + 1}`}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn--ghost btn--sm af-rows__add" onClick={add}>
        <Plus size={14} aria-hidden="true" /> {addLabel}
      </button>
    </div>
  );
}
