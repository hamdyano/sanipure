import { useEffect, useRef, useState, type ChangeEvent } from "react";
import axios from "axios";
import { uploadProductImage } from "../../api/clientApi";
import {
  arrangeSeries,
  createCollection,
  deleteCollection,
  getManagedCollections,
  toCollectionSeries,
  updateCollection,
  type ManagedSeries,
  type SeriesColorInput,
  type SeriesInput,
  type SeriesPieceInput,
} from "../../api/collectionsApi";
import {
  BATHROOM_SERIES,
  GLAZE_COLORS,
  PIECE_GROUPS,
  type PieceGroup,
} from "../../data/bathroomCollection";
import SeriesSection from "../shared/SeriesSection";
import MarketPicker, { MarketBadge } from "./MarketPicker";
import { ALL_MARKETS, type Market } from "../../lib/markets";
import { showErrorToast, showSuccessToast, showUnexpectedErrorToast } from "../../lib/toast";

// Dashboard form for the Bathroom Collection page: each series has a name,
// description and cover photo, then its pieces (washbasins, toilets, bidets,
// sets), each with a photo, sizes, colours, features and an optional note.
// Everything shown on the page in the series' section comes from here.

const MAX_PIECES = 30;
const FEATURE_SUGGESTIONS = ["HydroJet", "Rimless", "Soft Close"];

const inputClasses =
  "w-full rounded-md border border-white/20 bg-transparent px-4 py-3 text-sm text-white placeholder-white/40 outline-none transition-colors focus:border-white";
const selectClasses =
  "w-full rounded-md border border-white/20 bg-[#0d0d0d] px-4 py-3 text-sm text-white outline-none transition-colors focus:border-white";
const optionClasses = "bg-[#0d0d0d] text-white";
const smallButtonClasses =
  "shrink-0 rounded-full border border-white/30 px-5 text-sm text-white transition-colors hover:border-white";

interface ImageSlot {
  file: File | null;
  /** A saved URL, or a local blob: URL for a newly picked file. */
  preview: string | null;
}

interface PieceSlot {
  /** Stable React key, so reordering doesn't mix up inputs. */
  key: number;
  name: string;
  group: PieceGroup;
  image: ImageSlot;
  sizes: string[];
  colors: SeriesColorInput[];
  features: string[];
  note: string;
}

let nextPieceKey = 1;

// A series in the page's order, for the numbers and the order list.
interface OrderEntry {
  key: string;
  name: string;
  /** Added from the dashboard, rather than built in. */
  added?: boolean;
}

const DRAFT_KEY = "__draft__";

const emptyPiece = (): PieceSlot => ({
  key: nextPieceKey++,
  name: "",
  group: "Washbasin",
  image: { file: null, preview: null },
  sizes: [],
  colors: [],
  features: [],
  note: "",
});

const reportError = (err: unknown) => {
  if (axios.isAxiosError(err) && typeof err.response?.data?.message === "string") {
    showErrorToast(err.response.data.message);
  } else {
    showUnexpectedErrorToast();
  }
};

const formatTime = (at: string) =>
  new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const pickedImage = (event: ChangeEvent<HTMLInputElement>): ImageSlot | null => {
  const file = event.target.files?.[0];
  event.target.value = ""; // so picking the same file again still fires onChange
  return file ? { file, preview: URL.createObjectURL(file) } : null;
};

// A list of short values (sizes, features) typed one at a time. A value left
// in the box is added when the box loses focus, so Save never drops it.
const ChipInput = ({
  values,
  onChange,
  placeholder,
  suffix,
  suggestions = [],
}: {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  suffix?: string;
  suggestions?: string[];
}) => {
  const [draft, setDraft] = useState("");

  const add = (raw: string) => {
    const value = raw.trim();
    if (value && !values.includes(value)) onChange([...values, value]);
    setDraft("");
  };

  const missingSuggestions = suggestions.filter((s) => !values.includes(s));

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => add(draft)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
            }
          }}
          className={inputClasses}
          placeholder={placeholder}
        />
        <button type="button" onClick={() => add(draft)} className={smallButtonClasses}>
          Add
        </button>
      </div>
      {(values.length > 0 || missingSuggestions.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {values.map((value) => (
            <span
              key={value}
              className="flex items-center gap-2 rounded-full border border-white/30 px-3 py-1 text-xs text-white/80"
            >
              {value}
              {suffix && <span className="text-white/40">{suffix}</span>}
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v !== value))}
                aria-label={`Remove ${value}`}
                className="text-white/50 hover:text-white"
              >
                ×
              </button>
            </span>
          ))}
          {missingSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => add(suggestion)}
              className="rounded-full border border-dashed border-white/20 px-3 py-1 text-xs text-white/50 transition-colors hover:border-white/60 hover:text-white"
            >
              + {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// The glazes used across the built-in series as one-click toggles, plus any
// other colour with its own name and swatch.
const ColorPicker = ({
  colors,
  onChange,
}: {
  colors: SeriesColorInput[];
  onChange: (colors: SeriesColorInput[]) => void;
}) => {
  const [customName, setCustomName] = useState("");
  const [customHex, setCustomHex] = useState("#8a8a8a");

  const has = (name: string) => colors.some((c) => c.name.toLowerCase() === name.toLowerCase());

  const toggle = (name: string, hex: string) =>
    onChange(has(name) ? colors.filter((c) => c.name !== name) : [...colors, { name, hex }]);

  const addCustom = () => {
    const name = customName.trim();
    if (!name) return;
    if (has(name)) {
      showErrorToast(`"${name}" is already added.`);
      return;
    }
    onChange([...colors, { name, hex: customHex }]);
    setCustomName("");
  };

  const customColors = colors.filter((c) => !(c.name in GLAZE_COLORS));

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(GLAZE_COLORS).map(([name, hex]) => {
          const active = has(name);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(name, hex)}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "border-white bg-white text-black"
                  : "border-white/20 text-white/70 hover:border-white/60 hover:text-white"
              }`}
            >
              <span
                className="h-4 w-4 rounded-full border border-black/20"
                style={{ backgroundColor: hex }}
              />
              {name}
            </button>
          );
        })}
        {customColors.map((color) => (
          <span
            key={color.name}
            className="flex items-center gap-2 rounded-full border border-white bg-white px-3 py-1.5 text-sm text-black"
          >
            <span
              className="h-4 w-4 rounded-full border border-black/20"
              style={{ backgroundColor: color.hex }}
            />
            {color.name}
            <button
              type="button"
              onClick={() => onChange(colors.filter((c) => c.name !== color.name))}
              aria-label={`Remove ${color.name}`}
              className="text-black/50 hover:text-black"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <input
          type="color"
          value={customHex}
          onChange={(e) => setCustomHex(e.target.value)}
          aria-label="Other colour's swatch"
          className="h-11 w-12 shrink-0 cursor-pointer rounded-md border border-white/20 bg-transparent p-1"
        />
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
          className={inputClasses}
          placeholder="Other colour, e.g. Matte Grey"
        />
        <button type="button" onClick={addCustom} className={smallButtonClasses}>
          Add
        </button>
      </div>
    </div>
  );
};

const PhotoPicker = ({
  slot,
  onPick,
  label,
  aspect = "aspect-[4/3]",
}: {
  slot: ImageSlot;
  onPick: (slot: ImageSlot) => void;
  label: string;
  aspect?: string;
}) => (
  <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/20 p-4">
    {slot.preview ? (
      <img src={slot.preview} alt="" className={`${aspect} w-full rounded-lg object-cover`} />
    ) : (
      <div
        className={`${aspect} flex w-full items-center justify-center rounded-lg border border-white/10 text-sm text-white/40`}
      >
        No photo
      </div>
    )}
    <p className="text-xs text-white/40">JPG, PNG or WEBP · up to 5MB</p>
    <label className="cursor-pointer rounded-full border border-white/30 px-6 py-2 text-sm text-white transition-colors hover:border-white">
      {slot.preview ? `Replace ${label}` : `Choose ${label}`}
      <input
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const picked = pickedImage(e);
          if (picked) onPick(picked);
        }}
      />
    </label>
  </div>
);

// A series saved with no markets (every one from before the choice existed)
// is shown to everyone, as before. The server does the same.
const seriesMarkets = (series: ManagedSeries): Market[] =>
  series.markets?.length ? series.markets : ALL_MARKETS;

const CollectionManager = ({ onClose }: { onClose: () => void }) => {
  const [collections, setCollections] = useState<ManagedSeries[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  // Place on the page as typed; empty means at the end.
  const [position, setPosition] = useState("");
  const positionValue = /^\s*\d+\s*$/.test(position) && Number(position) >= 1 ? Number(position) : null;
  // Who sees the series on the page: Egypt, International or both.
  const [markets, setMarkets] = useState<Market[]>(ALL_MARKETS);
  const [cover, setCover] = useState<ImageSlot>({ file: null, preview: null });
  const [pieces, setPieces] = useState<PieceSlot[]>([emptyPiece()]);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const formRef = useRef<HTMLHeadingElement>(null);

  const load = async () => {
    try {
      setCollections(await getManagedCollections());
    } catch (err) {
      reportError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    getManagedCollections()
      .then((list) => !cancelled && setCollections(list))
      .catch((err) => !cancelled && reportError(err))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setPosition("");
    setMarkets(ALL_MARKETS);
    setCover({ file: null, preview: null });
    setPieces([emptyPiece()]);
    setShowPreview(false);
  };

  const openEditForm = (series: ManagedSeries) => {
    setEditingId(series.id);
    setName(series.name);
    setDescription(series.description);
    setPosition(series.position ? String(series.position) : "");
    setMarkets(seriesMarkets(series));
    setCover({ file: null, preview: series.cover });
    setPieces(
      series.pieces.map((piece) => ({
        key: nextPieceKey++,
        name: piece.name,
        group: piece.group,
        image: { file: null, preview: piece.image },
        sizes: piece.sizes ?? [],
        colors: piece.colors ?? [],
        features: piece.features ?? [],
        note: piece.note ?? "",
      })),
    );
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updatePiece = (key: number, changes: Partial<PieceSlot>) =>
    setPieces((prev) => prev.map((p) => (p.key === key ? { ...p, ...changes } : p)));

  const movePiece = (index: number, step: -1 | 1) =>
    setPieces((prev) => {
      const target = index + step;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const addPiece = () =>
    setPieces((prev) => (prev.length >= MAX_PIECES ? prev : [...prev, emptyPiece()]));

  const removePiece = (key: number) => setPieces((prev) => prev.filter((p) => p.key !== key));

  // The form as it would be saved, with local previews standing in for photos
  // not uploaded yet — for the live preview.
  const draft: SeriesInput = {
    name: name.trim() || "Collection name",
    description: description.trim(),
    cover: cover.preview ?? "",
    pieces: pieces.map((piece) => ({
      name: piece.name.trim() || "Piece name",
      group: piece.group,
      image: piece.image.preview ?? "",
      sizes: piece.sizes,
      colors: piece.colors,
      features: piece.features,
      note: piece.note.trim(),
    })),
    position: positionValue,
    markets,
  };
  const previewSeries = toCollectionSeries(draft);

  // The page's order as it is now (for the numbers on the cards above), and
  // as it would be with this form saved (for the preview and the order list
  // under the Position box). The edited series keeps its place among the
  // others by age, which decides ties.
  const builtInEntries: OrderEntry[] = BATHROOM_SERIES.map((series) => ({
    key: `built-in-${series.id}`,
    name: series.name,
  }));
  const savedEntries = collections.map((series) => ({
    item: { key: series.id, name: series.name, added: true },
    position: series.position,
  }));
  const savedOrder = arrangeSeries(builtInEntries, savedEntries);
  const draftEntry = {
    item: { key: DRAFT_KEY, name: name.trim() || "This collection", added: true },
    position: positionValue,
  };
  const draftOrder = arrangeSeries(
    builtInEntries,
    editingId
      ? savedEntries.map((entry) => (entry.item.key === editingId ? draftEntry : entry))
      : [...savedEntries, draftEntry],
  );
  const previewIndex = draftOrder.findIndex((entry) => entry.key === DRAFT_KEY);

  const handleSave = async () => {
    if (!name.trim()) return showErrorToast("Enter the collection's name.");
    if (position.trim() && positionValue === null) {
      return showErrorToast("The position must be a whole number, 1 or more.");
    }
    if (!cover.preview) return showErrorToast("Choose a cover photo.");
    if (pieces.length === 0) return showErrorToast("Add at least one piece.");
    for (const [i, piece] of pieces.entries()) {
      if (!piece.name.trim()) return showErrorToast(`Enter a name for piece ${i + 1}.`);
      if (!piece.image.preview) return showErrorToast(`Choose a photo for "${piece.name.trim()}".`);
    }

    setSaving(true);
    try {
      // One upload at a time (see ProductManager's handleSave for why).
      const coverUrl = cover.file ? await uploadProductImage(cover.file) : cover.preview;
      const savedPieces: SeriesPieceInput[] = [];
      for (const piece of pieces) {
        const image = piece.image.file
          ? await uploadProductImage(piece.image.file)
          : (piece.image.preview as string);
        savedPieces.push({
          name: piece.name.trim(),
          group: piece.group,
          image,
          ...(piece.sizes.length ? { sizes: piece.sizes } : {}),
          ...(piece.colors.length ? { colors: piece.colors } : {}),
          ...(piece.features.length ? { features: piece.features } : {}),
          ...(piece.note.trim() ? { note: piece.note.trim() } : {}),
        });
      }

      const payload: SeriesInput = {
        name: name.trim(),
        description: description.trim(),
        cover: coverUrl,
        pieces: savedPieces,
        position: positionValue,
        markets,
      };

      if (editingId) {
        await updateCollection(editingId, payload);
        showSuccessToast("Collection updated successfully");
      } else {
        await createCollection(payload);
        showSuccessToast("Collection added successfully");
      }
      resetForm();
      load();
    } catch (err) {
      reportError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (series: ManagedSeries) => {
    if (!window.confirm(`Delete the "${series.name}" collection? This can't be undone.`)) return;
    setDeletingId(series.id);
    try {
      await deleteCollection(series.id);
      showSuccessToast("Collection deleted successfully");
      if (editingId === series.id) resetForm();
      setCollections((prev) => prev.filter((c) => c.id !== series.id));
    } catch (err) {
      reportError(err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-8">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-white">Bathroom Collections</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-white/60 transition-colors hover:text-white"
        >
          Close
        </button>
      </div>

      <p className="mb-6 text-sm text-white/50">
        Collections added here appear on the Bathroom Collection page alongside the{" "}
        {BATHROOM_SERIES.length} built-in series, at the position you choose.
      </p>

      {loading && <p className="mb-6 text-sm text-white/60">Loading collections…</p>}

      {!loading && collections.length > 0 && (
        <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((series) => (
            <div
              key={series.id}
              className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-black"
            >
              <img src={series.cover} alt="" className="aspect-[4/3] w-full object-cover" />
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wide text-white/40">
                    Series{" "}
                    {String(savedOrder.findIndex((e) => e.key === series.id) + 1).padStart(2, "0")}
                    {series.position === null && " · at the end"}
                  </p>
                  <p className="truncate text-sm font-medium text-white">{series.name}</p>
                  <MarketBadge markets={seriesMarkets(series)} />
                  <p className="text-xs text-white/50">
                    {series.pieces.length} piece{series.pieces.length === 1 ? "" : "s"}
                  </p>
                  <p
                    className="mt-1 truncate text-xs text-white/40"
                    title={series.createdByEmail ?? undefined}
                  >
                    Added by {series.createdByEmail ?? "a removed account"}
                  </p>
                  {series.lastEditedAt && (
                    <p className="mt-1 text-xs text-white/40">
                      <span className="block truncate" title={series.lastEditedByEmail ?? undefined}>
                        Edited by {series.lastEditedByEmail ?? "a removed account"}
                      </span>
                      <span className="block">{formatTime(series.lastEditedAt)}</span>
                    </p>
                  )}
                </div>
                <div className="mt-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditForm(series)}
                    className="flex-1 rounded-full border border-white/30 px-3 py-2 text-xs font-medium uppercase tracking-wide text-white transition-colors hover:border-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(series)}
                    disabled={deletingId === series.id}
                    className="flex-1 rounded-full border border-red-500/40 px-3 py-2 text-xs font-medium uppercase tracking-wide text-red-300 transition-colors hover:border-red-400 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {deletingId === series.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h3 ref={formRef} className="mb-4 scroll-mt-6 text-lg font-semibold text-white">
        {editingId ? "Edit Collection" : "Add Collection"}
      </h3>

      {/* The series itself: what shows in the big block next to the cover. */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <MarketPicker value={markets} onChange={setMarkets} />
          <div>
            <label className="mb-1 block text-sm text-white/70">Collection Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClasses}
              placeholder="e.g. Kepler"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-white/70">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={7}
              className={`${inputClasses} resize-none`}
              placeholder="e.g. Boldness has been the keyword for creating Kepler…"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-white/70">
              Position on the page{" "}
              <span className="text-xs text-white/40">(optional, 1 = first)</span>
            </label>
            <input
              type="number"
              min={1}
              step={1}
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className={`${inputClasses} max-w-[10rem]`}
              placeholder="e.g. 10"
            />
            <p className="mt-2 text-xs text-white/40">
              The series at that number and after it move down one. Leave empty to add it at the
              end.
            </p>
            <ol className="mt-3 flex flex-wrap gap-1.5" aria-label="Order on the page">
              {draftOrder.map((entry, index) => (
                <li
                  key={entry.key}
                  className={`rounded-full border px-2.5 py-1 text-[0.6875rem] ${
                    entry.key === DRAFT_KEY
                      ? "border-white bg-white font-medium text-black"
                      : entry.added
                        ? "border-white/30 text-white/70"
                        : "border-white/10 text-white/40"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")} {entry.name}
                </li>
              ))}
            </ol>
          </div>
          <p className="text-xs text-white/40">
            The series number, the pieces count (e.g. "4 washbasins · 2 toilets"), and the
            Colours and Features summary are filled in automatically.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-sm text-white/70">Cover Photo</label>
          <PhotoPicker slot={cover} onPick={setCover} label="Cover" />
        </div>
      </div>

      {/* The pieces: one card each under the series. */}
      <div className="mt-10 border-t border-white/10 pt-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h4 className="text-sm font-semibold uppercase tracking-wide text-white/60">
            Pieces ({pieces.length})
          </h4>
          <button
            type="button"
            onClick={addPiece}
            disabled={pieces.length >= MAX_PIECES}
            className="rounded-full border border-white/30 px-5 py-2 text-sm text-white transition-colors hover:border-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            + Add Piece
          </button>
        </div>

        {pieces.length === 0 && (
          <p className="text-sm text-white/40">No pieces yet. A collection needs at least one.</p>
        )}

        <div className="flex flex-col gap-6">
          {pieces.map((piece, index) => (
            <div key={piece.key} className="rounded-xl border border-white/10 p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-white">
                  Piece {index + 1}
                  {piece.name.trim() && (
                    <span className="ml-2 font-normal text-white/50">{piece.name.trim()}</span>
                  )}
                </p>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => movePiece(index, -1)}
                    disabled={index === 0}
                    aria-label="Move up"
                    title="Move up"
                    className="text-white/60 hover:text-white disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => movePiece(index, 1)}
                    disabled={index === pieces.length - 1}
                    aria-label="Move down"
                    title="Move down"
                    className="text-white/60 hover:text-white disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removePiece(piece.key)}
                    className="text-red-300 transition-colors hover:text-red-200"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_16.25rem]">
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_11.25rem]">
                    <div>
                      <label className="mb-1 block text-sm text-white/70">Piece Name</label>
                      <input
                        type="text"
                        value={piece.name}
                        onChange={(e) => updatePiece(piece.key, { name: e.target.value })}
                        className={inputClasses}
                        placeholder="e.g. Above-Counter Washbasin"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm text-white/70">Type</label>
                      <select
                        value={piece.group}
                        onChange={(e) =>
                          updatePiece(piece.key, { group: e.target.value as PieceGroup })
                        }
                        className={selectClasses}
                      >
                        {PIECE_GROUPS.map((group) => (
                          <option key={group} value={group} className={optionClasses}>
                            {group}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm text-white/70">
                      Sizes <span className="text-xs text-white/40">(in cm, optional)</span>
                    </label>
                    <ChipInput
                      values={piece.sizes}
                      onChange={(sizes) => updatePiece(piece.key, { sizes })}
                      placeholder="e.g. 80 × 49  or  Ø 48"
                      suffix="cm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm text-white/70">
                      Colours <span className="text-xs text-white/40">(optional)</span>
                    </label>
                    <ColorPicker
                      colors={piece.colors}
                      onChange={(colors) => updatePiece(piece.key, { colors })}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm text-white/70">
                      Features <span className="text-xs text-white/40">(optional)</span>
                    </label>
                    <ChipInput
                      values={piece.features}
                      onChange={(features) => updatePiece(piece.key, { features })}
                      placeholder="e.g. HydroJet"
                      suggestions={FEATURE_SUGGESTIONS}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm text-white/70">
                      Note{" "}
                      <span className="text-xs text-white/40">
                        (optional, e.g. for a set or a finish)
                      </span>
                    </label>
                    <textarea
                      value={piece.note}
                      onChange={(e) => updatePiece(piece.key, { note: e.target.value })}
                      rows={2}
                      className={`${inputClasses} resize-none`}
                      placeholder="e.g. The collection in a matte-black finish."
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm text-white/70">Piece Photo</label>
                  <PhotoPicker
                    slot={piece.image}
                    onPick={(image) => updatePiece(piece.key, { image })}
                    label="Photo"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {pieces.length > 0 && (
          <button
            type="button"
            onClick={addPiece}
            disabled={pieces.length >= MAX_PIECES}
            className="mt-6 w-full rounded-xl border border-dashed border-white/20 py-4 text-sm text-white/60 transition-colors hover:border-white/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            + Add Another Piece
          </button>
        )}
      </div>

      {/* Exactly how the series will look on the page. */}
      <div className="mt-10 border-t border-white/10 pt-8">
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="text-sm font-semibold uppercase tracking-wide text-white/60 transition-colors hover:text-white"
        >
          {showPreview ? "▾ Hide Preview" : "▸ Show Preview"}
        </button>
        {showPreview && (
          <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-black px-6 lg:px-10">
            <SeriesSection
              series={previewSeries}
              index={previewIndex}
              pieces={previewSeries.pieces}
            />
          </div>
        )}
      </div>

      <div className="mt-8 flex justify-center gap-4">
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="rounded-full border border-white/30 px-10 py-3 text-sm font-medium uppercase tracking-wide text-white transition-colors hover:border-white"
          >
            Cancel Edit
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-full bg-white px-10 py-3 text-sm font-medium uppercase tracking-wide text-black transition-colors hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
};

export default CollectionManager;
