import { AlertCircle, ExternalLink, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { RESOURCE_CONFIGS } from "../../configs/resources";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { defaultsFromFields, formFromDoc, payloadFromForm, toFieldErrors, validateRequired } from "../../lib/admin";
import { ApiError, errorMessage } from "../../lib/api";
import { cx, truncate } from "../../lib/format";
import { createResource, deleteResource, listResource, updateResource, type ResourceListResult } from "../../services/admin";
import type { ResourceKey } from "../../types";
import { AdminField, type AdminFieldDef } from "./fields";
import { AdminPageHead, AdminPagination, ConfirmDialog, Drawer } from "./ui";
import { EmptyState, ErrorState, Skeleton, Spinner } from "../Feedback";

interface EditorState {
  mode: "create" | "edit";
  id?: string;
  doc?: Record<string, any>;
  form: Record<string, unknown>;
}

function groupFields(fields: AdminFieldDef[]): Array<{ section?: string; fields: AdminFieldDef[] }> {
  const groups: Array<{ section?: string; fields: AdminFieldDef[] }> = [];
  for (const def of fields) {
    const last = groups[groups.length - 1];
    if (last && last.section === def.section) last.fields.push(def);
    else groups.push({ section: def.section, fields: [def] });
  }
  return groups;
}

function isLive(item: { published?: boolean; publishAt?: string | null } | null | undefined): boolean {
  if (!item?.published) return false;
  return !item.publishAt || new Date(item.publishAt).getTime() <= Date.now();
}

function TableSkeleton({ columns }: { columns: number }) {
  const cells = Math.min(Math.max(columns, 3), 5);
  return (
    <div className="ad-table-skeleton" role="status" aria-label="Loading list">
      {Array.from({ length: 6 }).map((_, row) => (
        <div className="ad-table-skeleton__row" key={row}>
          {Array.from({ length: cells }).map((__, col) => (
            <Skeleton key={col} className={col === 0 ? "ad-table-skeleton__title" : "ad-table-skeleton__cell"} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Generic list + create/edit/delete manager for content collections. */
export function ResourceManager({ resource }: { resource: ResourceKey }) {
  // Keyed so switching between collections resets search, filters, sort and page.
  return <ResourceManagerInner key={resource} resource={resource} />;
}

function ResourceManagerInner({ resource }: { resource: ResourceKey }) {
  const config = RESOURCE_CONFIGS[resource];
  const { token, admin } = useAuth();
  const toast = useToast();
  const isSuperAdmin = admin?.role === "super_admin";

  /* ------------------------------ List state ------------------------------ */

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState(config.defaultSort);
  const [page, setPage] = useState(1);
  const filtersKey = JSON.stringify(filters);

  const query = useMemo(() => {
    const q: Record<string, string | number | undefined> = { page, sort };
    if (debouncedSearch.trim()) q.search = debouncedSearch.trim();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== "") q[key] = value;
    }
    return q;
  }, [page, sort, debouncedSearch, filtersKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const { data, loading, error, reload } = useAsync<ResourceListResult<any>>(
    (signal) => listResource<any>(token ?? "", resource, query, signal),
    [token, resource, page, sort, debouncedSearch, filtersKey]
  );

  // If the current page disappears (e.g. after deleting the last item on it), step back.
  useEffect(() => {
    if (!data || loading) return;
    const totalPages = Math.max(1, data.meta.totalPages ?? 1);
    if (page > totalPages) setPage(totalPages);
  }, [data, loading, page]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length + (search.trim() ? 1 : 0);

  function clearFilters() {
    setSearch("");
    setFilters({});
    setPage(1);
  }

  /* ----------------------------- Editor state ----------------------------- */

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const groups = useMemo(() => groupFields(config.fields), [config.fields]);

  function openCreate() {
    setFieldErrors({});
    setFormError(null);
    setDirty(false);
    setEditor({ mode: "create", form: defaultsFromFields(config.fields) });
    setEditorOpen(true);
  }

  function openEdit(item: Record<string, any>) {
    setFieldErrors({});
    setFormError(null);
    setDirty(false);
    setEditor({ mode: "edit", id: item.id, doc: item, form: formFromDoc(item, config.fields) });
    setEditorOpen(true);
  }

  function requestCloseEditor() {
    if (saving) return;
    if (dirty) setConfirmDiscard(true);
    else setEditorOpen(false);
  }

  function handleFieldChange(name: string, value: unknown) {
    setEditor((prev) => (prev ? { ...prev, form: { ...prev.form, [name]: value } } : prev));
    setDirty(true);
    setFormError(null);
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || saving) return;

    const requiredErrors = validateRequired(editor.form, config.fields);
    if (Object.keys(requiredErrors).length > 0) {
      setFieldErrors(requiredErrors);
      setFormError("Please complete the highlighted fields.");
      return;
    }

    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    const payload = payloadFromForm(editor.form, config.fields);
    const creating = editor.mode === "create";

    try {
      if (creating) {
        await createResource(token ?? "", resource, payload);
      } else {
        await updateResource(token ?? "", resource, editor.id as string, payload);
      }
      toast.success(`${config.singular} ${creating ? "created" : "updated"}.`);
      setDirty(false);
      setEditorOpen(false);
      if (creating) {
        if (page !== 1) setPage(1);
        reload();
      } else {
        reload();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          toast.error(err.message);
          return;
        }
        const mapped = toFieldErrors(err.errors);
        setFieldErrors(mapped);
        if (err.errors.length > 0) {
          setFormError(
            Object.keys(mapped).length > 0 ? "Please check the highlighted fields and try again." : err.message
          );
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  /* ----------------------------- Delete state ----------------------------- */

  const [deleteTarget, setDeleteTarget] = useState<Record<string, any> | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteResource(token ?? "", resource, deleteTarget.id);
      toast.success(`${config.singular} deleted.`);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Unable to delete this item."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  /* --------------------------------- Render -------------------------------- */

  const editorTitle = editor
    ? editor.mode === "create"
      ? `New ${config.singular.toLowerCase()}`
      : truncate(config.rowTitle(editor.doc ?? {}), 52) || config.singular
    : "";
  const editorLive = editor?.mode === "edit" && config.viewPath && isLive(editor.doc);

  return (
    <div className="ad-page">
      <AdminPageHead
        eyebrow="Content"
        title={config.title}
        description={config.description}
        actions={
          <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
            <Plus size={16} aria-hidden="true" /> New {config.singular.toLowerCase()}
          </button>
        }
      />

      <div className="ad-toolbar">
        <div className="search-field ad-toolbar__search">
          <Search size={17} aria-hidden="true" />
          <input
            className="search-field__input"
            type="search"
            value={search}
            placeholder={config.searchPlaceholder}
            aria-label={`Search ${config.title}`}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button
              type="button"
              className="search-field__clear"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              aria-label="Clear search"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="ad-toolbar__controls">
          {config.filters.map((filter) => (
            <select
              key={filter.key}
              className="select select--sm ad-toolbar__select"
              value={filters[filter.key] ?? ""}
              aria-label={`Filter by ${filter.label}`}
              onChange={(event) => {
                const value = event.target.value;
                setFilters((prev) => ({ ...prev, [filter.key]: value }));
                setPage(1);
              }}
            >
              <option value="">{filter.label}: All</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ))}
          {config.sorts.length > 1 && (
            <select
              className="select select--sm ad-toolbar__select"
              value={sort}
              aria-label="Sort list"
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
            >
              {config.sorts.map((option) => (
                <option key={option.value} value={option.value}>
                  Sort: {option.label}
                </option>
              ))}
            </select>
          )}
          {activeFilterCount > 0 && (
            <button type="button" className="text-link text-link--button ad-toolbar__clear" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      <section className="ad-panel" aria-label={`${config.title} list`}>
        <div className="ad-panel__head">
          <p className="ad-panel__count">
            {data ? (
              <>
                {data.meta.total} {data.meta.total === 1 ? "item" : "items"}
                {activeFilterCount > 0 ? " matching your filters" : ""}
              </>
            ) : (
              "Loading…"
            )}
          </p>
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            onClick={reload}
            disabled={loading}
            aria-label={`Refresh ${config.title}`}
            title="Refresh"
          >
            <RefreshCw size={15} className={loading ? "spin" : undefined} aria-hidden="true" />
          </button>
        </div>

        {error && !data ? (
          <ErrorState title={`Unable to load ${config.title.toLowerCase()}`} message={error} onRetry={reload} />
        ) : !data ? (
          <TableSkeleton columns={config.columns.length} />
        ) : data.items.length === 0 ? (
          <EmptyState
            title={activeFilterCount > 0 ? "No matches found" : `No ${config.title.toLowerCase()} yet`}
            message={
              activeFilterCount > 0
                ? "Try a different search term, or clear the active filters to see everything."
                : `Create the first ${config.singular.toLowerCase()} to get started. Nothing is public until you publish it.`
            }
          >
            {activeFilterCount > 0 ? (
              <button type="button" className="btn btn--ghost btn--sm" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
                <Plus size={15} aria-hidden="true" /> New {config.singular.toLowerCase()}
              </button>
            )}
          </EmptyState>
        ) : (
          <>
            {error && (
              <div className="form-alert ad-panel__alert" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            <div className={cx("admin-table-wrap", loading && "is-refreshing")}>
              <table className="admin-table">
                <thead>
                  <tr>
                    {config.columns.map((column) => (
                      <th key={column.key} scope="col" className={column.className}>
                        {column.label}
                      </th>
                    ))}
                    <th scope="col" className="ad-col-actions">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item: Record<string, any>) => {
                    const title = config.rowTitle(item);
                    const viewPath = config.viewPath && isLive(item) ? config.viewPath(item) : null;
                    return (
                      <tr key={item.id} className="admin-table__row" onClick={() => openEdit(item)}>
                        {config.columns.map((column) => (
                          <td key={column.key} data-label={column.label} className={column.className}>
                            {column.render(item)}
                          </td>
                        ))}
                        <td className="ad-col-actions">
                          <div className="ad-row-actions">
                            {viewPath && (
                              <a
                                className="ad-iconbtn"
                                href={viewPath}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(event) => event.stopPropagation()}
                                aria-label={`View ${title} on the public website`}
                                title="View on website"
                              >
                                <ExternalLink size={15} aria-hidden="true" />
                              </a>
                            )}
                            <button
                              type="button"
                              className="ad-iconbtn"
                              onClick={(event) => {
                                event.stopPropagation();
                                openEdit(item);
                              }}
                              aria-label={`Edit ${title}`}
                              title="Edit"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            {isSuperAdmin && (
                              <button
                                type="button"
                                className="ad-iconbtn ad-iconbtn--danger"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setDeleteTarget(item);
                                }}
                                aria-label={`Delete ${title}`}
                                title="Delete"
                              >
                                <Trash2 size={15} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <AdminPagination
              page={data.meta.page ?? page}
              totalPages={Math.max(1, data.meta.totalPages ?? 1)}
              total={data.meta.total}
              onPage={setPage}
              busy={loading}
            />
          </>
        )}
      </section>

      <Drawer
        open={editorOpen}
        onClose={requestCloseEditor}
        eyebrow={`${config.title} · ${editor?.mode === "edit" ? "Editing" : "New"}`}
        title={editorTitle}
        subtitle={editor?.mode === "edit" ? "Saved changes go live immediately when the item is published." : "New items start as drafts until you publish them."}
        footer={
          <>
            {editorLive && editor?.doc && config.viewPath && (
              <a className="btn btn--ghost btn--sm" href={config.viewPath(editor.doc)} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={14} aria-hidden="true" /> View on site
              </a>
            )}
            <div className="ad-drawer__foot-actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={requestCloseEditor} disabled={saving}>
                Cancel
              </button>
              <button type="submit" form="resource-editor-form" className="btn btn--primary btn--sm" disabled={saving}>
                {saving && <Spinner size={15} aria-hidden="true" />}
                {saving ? "Saving…" : editor?.mode === "edit" ? "Save changes" : `Create ${config.singular.toLowerCase()}`}
              </button>
            </div>
          </>
        }
      >
        <form id="resource-editor-form" className="ad-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="form-alert" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}
          {editor &&
            groups.map((group) => (
              <fieldset className="ad-form__group" key={group.section ?? "general"}>
                {group.section && <legend className="ad-form__legend">{group.section}</legend>}
                <div className="ad-form__grid">
                  {group.fields.map((def) => (
                    <AdminField
                      key={def.name}
                      def={def}
                      value={editor.form[def.name]}
                      error={fieldErrors[def.name]}
                      onChange={handleFieldChange}
                      idPrefix={`rf-${resource}`}
                    />
                  ))}
                </div>
              </fieldset>
            ))}
        </form>
      </Drawer>

      <ConfirmDialog
        open={confirmDiscard}
        title="Discard unsaved changes?"
        message="Your edits to this item have not been saved. Closing the panel now will lose them."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setConfirmDiscard(false);
          setDirty(false);
          setEditorOpen(false);
        }}
        onCancel={() => setConfirmDiscard(false)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Delete this ${config.singular.toLowerCase()}?`}
        message={
          <>
            <strong>{truncate(config.rowTitle(deleteTarget ?? {}), 70)}</strong> will be permanently removed from the website
            and the database. This cannot be undone.
          </>
        }
        confirmLabel="Delete permanently"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
