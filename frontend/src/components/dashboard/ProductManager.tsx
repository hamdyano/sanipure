import { useEffect, useRef, useState, type ChangeEvent } from "react";
import axios from "axios";
import type {
  CatalogResponse,
  ManagedProduct,
  Product,
  ProductChange,
  ProductDisplay,
  ProductDisplaySize,
  ProductInput,
  ProductRequiredItem,
} from "../../api/clientApi";
import {
  dismissDeletedProduct,
  toSizeEntries,
  uploadProductFile,
  uploadProductImage,
} from "../../api/clientApi";
import {
  showErrorToast,
  showSuccessToast,
  showUnexpectedErrorToast,
} from "../../lib/toast";

const MAX_GALLERY_IMAGES = 5;
const MAX_COLORS = 8;
const MAX_REQUIRED_ITEMS = 10;
const MAX_REQUIRED_ITEM_IMAGES = 4;

interface ColorSlot {
  name: string;
  code: string;
  /** Place among the colours as typed, "1" = shown first. */
  order: string;
  file: File | null;
  preview: string | null;
}

interface ImageSlot {
  file: File | null;
  preview: string | null;
}

const emptyImageSlots = (count = MAX_GALLERY_IMAGES): ImageSlot[] =>
  Array.from({ length: count }, () => ({ file: null, preview: null }));

interface RequiredItemSlot {
  name: string;
  productCode: string;
  color: string;
  quantity: string;
  description: string;
  images: ImageSlot[];
}

type RequiredItemTextField = "name" | "productCode" | "color" | "quantity" | "description";

const emptyRequiredItem = (): RequiredItemSlot => ({
  name: "",
  productCode: "",
  color: "",
  quantity: "1",
  description: "",
  images: emptyImageSlots(MAX_REQUIRED_ITEM_IMAGES),
});

interface Filter {
  id: string;
  label: string;
  options: string[];
}

export interface ProductManagerApi {
  getAll: () => Promise<CatalogResponse>;
  getMine: () => Promise<ManagedProduct[]>;
  create: (payload: ProductInput) => Promise<Product>;
  update: (id: string, payload: ProductInput) => Promise<Product>;
  remove: (id: string) => Promise<void>;
}

interface ProductManagerProps {
  // The category's slug, e.g. "toilets".
  category: string;
  categoryLabel: string;
  api: ProductManagerApi;
  onClose: () => void;
  // Renders the "For Display" section below the filter attributes — the
  // full spec-sheet data (colors, gallery photos, types, sizes, design
  // file) shown on the product's public detail page. Only toilets use this
  // today; other categories keep the plain filter-attributes form.
  showDisplaySection?: boolean;
  // Filters (by id, e.g. "type") where a product can have several options at
  // once. They're shown as toggle chips instead of a dropdown and saved as a
  // list.
  multiSelectFilters?: string[];
  // Shows the Egypt / International choice above the product name. Visitors
  // in Egypt see Egypt products and everyone else International ones (found
  // from their IP on the server, see backend/src/geo.ts). Toilets only today.
  showMarketChoice?: boolean;
}

type Market = "egypt" | "international";

const MARKET_OPTIONS: { value: Market; label: string; hint: string }[] = [
  { value: "egypt", label: "Egypt", hint: "Shown to visitors in Egypt" },
  { value: "international", label: "International", hint: "Shown to visitors outside Egypt" },
];

// Products saved before the choice existed have no market and count as Egypt
// (the server does the same).
const marketOf = (product: Product): Market =>
  product.market === "international" ? "international" : "egypt";

const inputClasses =
  "w-full rounded-md border border-white/20 bg-transparent px-4 py-3 text-sm text-white placeholder-white/40 outline-none transition-colors focus:border-white";

// Native <select> popups ignore transparent backgrounds and fall back to the
// browser/OS default (white), so selects need an explicit solid background —
// and each <option> needs it too, since most browsers style options
// independently of the <select> itself.
const selectClasses =
  "w-full rounded-md border border-white/20 bg-[#0d0d0d] px-4 py-3 text-sm text-white outline-none transition-colors focus:border-white";
const optionClasses = "bg-[#0d0d0d] text-white";

const reportError = (err: unknown) => {
  if (
    axios.isAxiosError(err) &&
    err.response &&
    typeof err.response.data?.message === "string"
  ) {
    showErrorToast(err.response.data.message);
  } else {
    showUnexpectedErrorToast();
  }
};

// A filter attribute's value(s) as a list: one value, several (multi-select
// filters), or none.
const asList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === "string" && v.length > 0);
  }
  return typeof value === "string" && value.length > 0 ? [value] : [];
};

const describeProduct = (product: Product, filters: Filter[]) =>
  filters.flatMap((filter) => asList(product[filter.id])).join(" · ");

const formatChangeTime = (at: string) =>
  new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

// "Edited by a@b.com · 26 Nov 2026, 14:05" under a product, or the same with
// "Deleted by" on a deleted product's card.
const ChangeStamp = ({ change }: { change: ProductChange }) => (
  <p
    className={`mt-1 text-xs ${change.action === "deleted" ? "text-red-300/80" : "text-white/40"}`}
  >
    <span className="block truncate" title={change.email ?? undefined}>
      {change.action === "deleted" ? "Deleted" : "Edited"} by{" "}
      {change.email ?? "a removed account"}
    </span>
    <span className="block">{formatChangeTime(change.at)}</span>
  </p>
);

const ProductManager = ({
  category,
  categoryLabel,
  api,
  onClose,
  showDisplaySection = false,
  multiSelectFilters = [],
  showMarketChoice = false,
}: ProductManagerProps) => {
  const [myProducts, setMyProducts] = useState<ManagedProduct[]>([]);
  const [loadingMine, setLoadingMine] = useState(true);

  const [filters, setFilters] = useState<Filter[]>([]);
  const [loadingFilters, setLoadingFilters] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [market, setMarket] = useState<Market>("egypt");
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Record<string, string | string[]>>({});
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // "For Display" section state — see showDisplaySection above.
  const [productCode, setProductCode] = useState("");
  const [description, setDescription] = useState("");
  const [colors, setColors] = useState<ColorSlot[]>([]);
  const [galleryImages, setGalleryImages] = useState<ImageSlot[]>(emptyImageSlots());
  const [types, setTypes] = useState<string[]>([]);
  const [typeInput, setTypeInput] = useState("");
  const [sizes, setSizes] = useState<ProductDisplaySize[]>([]);
  const [sizeInput, setSizeInput] = useState("");
  const [sizeCodeInput, setSizeCodeInput] = useState("");
  const [designFile, setDesignFile] = useState<File | null>(null);
  const [designFileUrl, setDesignFileUrl] = useState<string | null>(null);

  // "For Required Items" section state — companion items shown under the
  // design file button on the product's detail page.
  const [requiredItems, setRequiredItems] = useState<RequiredItemSlot[]>([]);

  const loadMine = async () => {
    setLoadingMine(true);
    try {
      const mine = await api.getMine();
      setMyProducts(mine);
    } catch (err) {
      reportError(err);
    } finally {
      setLoadingMine(false);
    }
  };

  // Initial load. Both loading flags already start as true, so nothing is set
  // synchronously here; the cancelled flag keeps a StrictMode double-run (or
  // an unmount mid-request) from setting state or toasting twice.
  useEffect(() => {
    let cancelled = false;
    api
      .getMine()
      .then((mine) => !cancelled && setMyProducts(mine))
      .catch((err) => !cancelled && reportError(err))
      .finally(() => !cancelled && setLoadingMine(false));
    api
      .getAll()
      .then((catalog) => !cancelled && setFilters(catalog.filters))
      .catch((err) => !cancelled && reportError(err))
      .finally(() => !cancelled && setLoadingFilters(false));
    return () => {
      cancelled = true;
    };
  }, [api]);

  const resetForm = () => {
    setEditingId(null);
    setMarket("egypt");
    setName("");
    setSelected({});
    setImageFile(null);
    setImagePreview(null);
    setProductCode("");
    setDescription("");
    setColors([]);
    setGalleryImages(emptyImageSlots());
    setTypes([]);
    setTypeInput("");
    setSizes([]);
    setSizeInput("");
    setSizeCodeInput("");
    setDesignFile(null);
    setDesignFileUrl(null);
    setRequiredItems([]);
  };

  const formRef = useRef<HTMLHeadingElement>(null);

  const openEditForm = (product: Product) => {
    setEditingId(product.id);
    setMarket(marketOf(product));
    setName(product.name);
    const nextSelected: Record<string, string | string[]> = {};
    for (const [key, value] of Object.entries(product)) {
      if (key === "id" || key === "name" || key === "image" || key === "market") continue;
      if (typeof value === "string") nextSelected[key] = value;
      else if (Array.isArray(value)) nextSelected[key] = asList(value);
    }
    setSelected(nextSelected);
    setImageFile(null);
    setImagePreview(typeof product.image === "string" ? product.image : null);

    const display = (product.display as ProductDisplay | undefined) ?? {};
    setProductCode(display.productCode ?? "");
    setDescription(display.description ?? "");
    setColors(
      // Colours are saved sorted by their number, so one saved before numbers
      // existed shows its current place.
      (display.colors ?? []).map((color, index) => ({
        name: color.name,
        code: color.code ?? "",
        order: String(color.order ?? index + 1),
        file: null,
        preview: color.image ?? null,
      }))
    );
    const existingImages = display.images ?? [];
    setGalleryImages(
      emptyImageSlots().map((slot, index) => ({
        ...slot,
        preview: existingImages[index] ?? null,
      }))
    );
    setTypes(display.types ?? []);
    setTypeInput("");
    setSizes(toSizeEntries(display.sizes));
    setSizeInput("");
    setSizeCodeInput("");
    setDesignFile(null);
    setDesignFileUrl(display.designFile ?? null);
    setRequiredItems(
      (display.requiredItems ?? []).map((item) => ({
        name: item.name,
        productCode: item.productCode ?? "",
        color: item.color ?? "",
        quantity: item.quantity ?? "",
        description: item.description ?? "",
        images: emptyImageSlots(MAX_REQUIRED_ITEM_IMAGES).map((slot, index) => ({
          ...slot,
          preview: item.images?.[index] ?? null,
        })),
      }))
    );

    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Turns one option of a multi-select filter on or off. A product saved
  // before the filter became multi-select holds a single string, which
  // asList treats as a one-item list.
  const toggleMultiOption = (filterId: string, option: string) => {
    setSelected((prev) => {
      const current = asList(prev[filterId]);
      const next = current.includes(option)
        ? current.filter((o) => o !== option)
        : [...current, option];
      return { ...prev, [filterId]: next };
    });
  };

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setImageFile(file);
    if (file) setImagePreview(URL.createObjectURL(file));
  };

  const handleColorCountChange = (nextCount: number) => {
    setColors((prev) => {
      if (nextCount <= prev.length) return prev.slice(0, nextCount);
      const additions = Array.from({ length: nextCount - prev.length }, (_, i) => ({
        name: "",
        code: "",
        order: String(prev.length + i + 1),
        file: null,
        preview: null,
      }));
      return [...prev, ...additions];
    });
  };

  const updateColorField = (index: number, field: "name" | "code" | "order", value: string) => {
    setColors((prev) =>
      prev.map((color, i) => (i === index ? { ...color, [field]: value } : color))
    );
  };

  const handleColorImageChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    setColors((prev) =>
      prev.map((color, i) =>
        i === index ? { ...color, file, preview: URL.createObjectURL(file) } : color
      )
    );
  };

  const handleGalleryImageChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    setGalleryImages((prev) =>
      prev.map((slot, i) =>
        i === index ? { file, preview: URL.createObjectURL(file) } : slot
      )
    );
  };

  const clearGalleryImage = (index: number) => {
    setGalleryImages((prev) =>
      prev.map((slot, i) => (i === index ? { file: null, preview: null } : slot))
    );
  };

  const addType = () => {
    const value = typeInput.trim();
    if (!value) return;
    setTypes((prev) => [...prev, value]);
    setTypeInput("");
  };

  const removeType = (index: number) => {
    setTypes((prev) => prev.filter((_, i) => i !== index));
  };

  const addSize = () => {
    const value = sizeInput.trim();
    if (!value) return;
    const code = sizeCodeInput.trim();
    setSizes((prev) => [...prev, { name: value, ...(code ? { code } : {}) }]);
    setSizeInput("");
    setSizeCodeInput("");
  };

  const removeSize = (index: number) => {
    setSizes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDesignFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    setDesignFile(file);
  };

  const addRequiredItem = () => {
    setRequiredItems((prev) =>
      prev.length >= MAX_REQUIRED_ITEMS ? prev : [...prev, emptyRequiredItem()]
    );
  };

  const removeRequiredItem = (index: number) => {
    setRequiredItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateRequiredItemField = (
    index: number,
    field: RequiredItemTextField,
    value: string
  ) => {
    setRequiredItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const setRequiredItemImage = (itemIndex: number, slotIndex: number, slot: ImageSlot) => {
    setRequiredItems((prev) =>
      prev.map((item, i) =>
        i === itemIndex
          ? { ...item, images: item.images.map((s, j) => (j === slotIndex ? slot : s)) }
          : item
      )
    );
  };

  const handleRequiredItemImageChange = (
    itemIndex: number,
    slotIndex: number,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    setRequiredItemImage(itemIndex, slotIndex, { file, preview: URL.createObjectURL(file) });
  };

  const handleSave = async () => {
    if (!name.trim()) {
      showErrorToast("Enter a product name.");
      return;
    }
    if (
      showDisplaySection &&
      requiredItems.some(
        (item) =>
          !item.name.trim() &&
          (item.productCode.trim() ||
            item.color.trim() ||
            item.description.trim() ||
            item.images.some((slot) => slot.preview))
      )
    ) {
      showErrorToast("Enter a name for every required item.");
      return;
    }

    setSaving(true);
    try {
      // A newly-picked file needs to go to Supabase Storage first — imagePreview
      // for a new file is a local blob: URL, not something we can save.
      // Editing without picking a new file keeps whatever URL was already there.
      let imageUrl: string | undefined;
      if (imageFile) {
        imageUrl = await uploadProductImage(imageFile);
      } else if (imagePreview) {
        imageUrl = imagePreview;
      }

      let display: ProductDisplay | undefined;
      if (showDisplaySection) {
        // Uploaded one at a time, not via Promise.all — firing 5-10 large
        // multipart uploads at once turned out to be enough to make one of
        // them fail on an ordinary connection, which surfaced as a generic
        // "Something went wrong" with no indication of which file it was.
        const resolvedColorsRaw: Array<{ name: string; code?: string; image?: string; order?: number }> = [];
        for (const color of colors) {
          const order = Number(color.order);
          resolvedColorsRaw.push({
            name: color.name.trim(),
            ...(color.code.trim() ? { code: color.code.trim() } : {}),
            // The server saves the colours sorted by this.
            ...(color.order.trim() && Number.isInteger(order) && order >= 1 ? { order } : {}),
            image: color.file ? await uploadProductImage(color.file) : color.preview ?? undefined,
          });
        }
        const resolvedColors = resolvedColorsRaw.filter((color) => color.name || color.code || color.image);

        const resolvedImagesRaw: Array<string | undefined> = [];
        for (const slot of galleryImages) {
          resolvedImagesRaw.push(slot.file ? await uploadProductImage(slot.file) : slot.preview ?? undefined);
        }
        const resolvedImages = resolvedImagesRaw.filter((url): url is string => Boolean(url));

        let resolvedDesignFile = designFileUrl ?? undefined;
        if (designFile) {
          resolvedDesignFile = await uploadProductFile(designFile);
        }

        // A value typed into the Types/Sizes box counts even if "Add" was
        // never clicked — Save shouldn't silently drop it just because the
        // admin didn't take that extra step.
        const pendingType = typeInput.trim();
        const finalTypes =
          pendingType && !types.includes(pendingType) ? [...types, pendingType] : types;
        const pendingSize = sizeInput.trim();
        const pendingSizeCode = sizeCodeInput.trim();
        const finalSizes =
          pendingSize && !sizes.some((size) => size.name === pendingSize)
            ? [...sizes, { name: pendingSize, ...(pendingSizeCode ? { code: pendingSizeCode } : {}) }]
            : sizes;

        const resolvedRequiredItems: ProductRequiredItem[] = [];
        for (const item of requiredItems) {
          if (!item.name.trim()) continue;
          const images: string[] = [];
          for (const slot of item.images) {
            const url = slot.file ? await uploadProductImage(slot.file) : slot.preview;
            if (url) images.push(url);
          }
          resolvedRequiredItems.push({
            name: item.name.trim(),
            ...(item.productCode.trim() ? { productCode: item.productCode.trim() } : {}),
            ...(item.color.trim() ? { color: item.color.trim() } : {}),
            ...(item.quantity.trim() ? { quantity: item.quantity.trim() } : {}),
            ...(item.description.trim() ? { description: item.description.trim() } : {}),
            ...(images.length ? { images } : {}),
          });
        }

        const candidate: ProductDisplay = {
          ...(productCode.trim() ? { productCode: productCode.trim() } : {}),
          ...(description.trim() ? { description: description.trim() } : {}),
          ...(resolvedColors.length ? { colors: resolvedColors } : {}),
          ...(resolvedImages.length ? { images: resolvedImages } : {}),
          ...(finalTypes.length ? { types: finalTypes } : {}),
          ...(finalSizes.length ? { sizes: finalSizes } : {}),
          ...(resolvedDesignFile ? { designFile: resolvedDesignFile } : {}),
          ...(resolvedRequiredItems.length ? { requiredItems: resolvedRequiredItems } : {}),
        };
        if (Object.keys(candidate).length) display = candidate;
      }

      const payload: ProductInput = {
        name: name.trim(),
        ...selected,
        ...(showMarketChoice ? { market } : {}),
        ...(imageUrl ? { image: imageUrl } : {}),
        ...(display ? { display } : {}),
      };

      if (editingId) {
        await api.update(editingId, payload);
        showSuccessToast(`${categoryLabel.slice(0, -1)} updated successfully`);
      } else {
        await api.create(payload);
        showSuccessToast(`${categoryLabel.slice(0, -1)} added successfully`);
      }
      resetForm();
      loadMine();
    } catch (err) {
      reportError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    const confirmed = window.confirm(`Delete "${product.name}"? This can't be undone.`);
    if (!confirmed) return;

    setDeletingId(product.id);
    try {
      await api.remove(product.id);
      showSuccessToast(`${categoryLabel.slice(0, -1)} deleted successfully`);
      if (editingId === product.id) resetForm();
      loadMine();
    } catch (err) {
      reportError(err);
    } finally {
      setDeletingId(null);
    }
  };

  // The × on a deleted product's card: removes the card for everyone. It's
  // taken off the list straight away rather than reloading the whole list.
  const handleDismiss = async (product: Product) => {
    setDeletingId(product.id);
    try {
      await dismissDeletedProduct(category, product.id);
      setMyProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      reportError(err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-8">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-white">
          All {categoryLabel}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-white/60 transition-colors hover:text-white"
        >
          Close
        </button>
      </div>

      {!loadingMine && myProducts.length > 0 && (
        <div className="mb-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {myProducts.map((product) =>
            product.lastChange?.action === "deleted" ? (
            <div
              key={product.id}
              className="flex flex-col overflow-hidden rounded-xl border border-dashed border-red-500/30 bg-black"
            >
              <div className="flex aspect-square w-full items-center justify-center bg-red-500/5 text-xs uppercase tracking-wide text-red-300/60">
                Deleted
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="truncate text-sm font-medium text-white/50 line-through">
                  {product.name}
                </p>
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <ChangeStamp change={product.lastChange} />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDismiss(product)}
                    disabled={deletingId === product.id}
                    aria-label={`Remove "${product.name}" from the list`}
                    title="Remove from the list"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-red-500/40 text-red-300 transition-colors hover:border-red-400 hover:bg-red-500/10 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            ) : (
            <div
              key={product.id}
              className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-black"
            >
              <div className="aspect-square w-full overflow-hidden bg-white/5">
                {typeof product.image === "string" ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-white/30">
                    No image
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{product.name}</p>
                  {showMarketChoice && (
                    <span className="mt-1 inline-block rounded-full border border-white/20 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/70">
                      {marketOf(product) === "international" ? "International" : "Egypt"}
                    </span>
                  )}
                  <p className="truncate text-xs text-white/50">
                    {describeProduct(product, filters) || "No attributes set"}
                  </p>
                  <p
                    className="mt-1 truncate text-xs text-white/40"
                    title={product.addedBy?.email}
                  >
                    Added by {product.addedBy?.name ?? "a deleted account"}
                  </p>
                  {product.lastChange && <ChangeStamp change={product.lastChange} />}
                </div>
                <div className="mt-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditForm(product)}
                    className="flex-1 rounded-full border border-white/30 px-3 py-2 text-xs font-medium uppercase tracking-wide text-white transition-colors hover:border-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(product)}
                    disabled={deletingId === product.id}
                    className="flex-1 rounded-full border border-red-500/40 px-3 py-2 text-xs font-medium uppercase tracking-wide text-red-300 transition-colors hover:border-red-400 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {deletingId === product.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </div>
            </div>
            )
          )}
        </div>
      )}

      <h3 ref={formRef} className="mb-4 scroll-mt-6 text-lg font-semibold text-white">
        {editingId ? `Edit ${categoryLabel.slice(0, -1)}` : `Add ${categoryLabel.slice(0, -1)}`}
      </h3>

      {showMarketChoice && (
        <div className="mb-6">
          <label className="mb-1 block text-sm text-white/70">Show To</label>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Show to">
            {MARKET_OPTIONS.map((option) => {
              const active = market === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMarket(option.value)}
                  title={option.hint}
                  className={`rounded-full border px-5 py-2 text-sm transition-colors ${
                    active
                      ? "border-white bg-white text-black"
                      : "border-white/20 text-white/70 hover:border-white/60 hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-white/40">
            {MARKET_OPTIONS.find((option) => option.value === market)?.hint}
          </p>
        </div>
      )}

      <div className="mb-6">
        <label className="mb-1 block text-sm text-white/70">Product Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClasses}
          placeholder="e.g. Kepler Stand Alone"
        />
      </div>

      {showDisplaySection && (
        <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-white/60">
          For Filtering
        </h4>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <h4 className="text-sm font-semibold uppercase tracking-wide text-white/60">
            Features (optional)
          </h4>
          {loadingFilters && <p className="text-sm text-white/60">Loading options…</p>}
          {filters.map((filter) => (
            <div key={filter.id}>
              <label className="mb-1 block text-sm text-white/70">
                {filter.label}
                {multiSelectFilters.includes(filter.id) && (
                  <span className="ml-2 text-xs text-white/40">(pick any)</span>
                )}
              </label>
              {multiSelectFilters.includes(filter.id) ? (
                <div className="flex flex-wrap gap-2" role="group" aria-label={filter.label}>
                  {filter.options.map((option) => {
                    const active = asList(selected[filter.id]).includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleMultiOption(filter.id, option)}
                        className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                          active
                            ? "border-white bg-white text-black"
                            : "border-white/20 text-white/70 hover:border-white/60 hover:text-white"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <select
                  value={asList(selected[filter.id])[0] ?? ""}
                  onChange={(e) =>
                    setSelected((prev) => ({ ...prev, [filter.id]: e.target.value }))
                  }
                  className={selectClasses}
                >
                  <option value="" className={optionClasses}>
                    — Not specified —
                  </option>
                  {filter.options.map((option) => (
                    <option key={option} value={option} className={optionClasses}>
                      {option}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-white/20 p-8">
          {imagePreview ? (
            <img
              src={imagePreview}
              alt="Product preview"
              className="h-48 w-48 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-48 w-48 items-center justify-center rounded-lg border border-white/10 text-center text-sm text-white/40">
              No image selected
            </div>
          )}
          <p className="text-xs text-white/40">JPG, PNG or WEBP · up to 5MB</p>
          <label className="cursor-pointer rounded-full border border-white/30 px-6 py-2 text-sm text-white transition-colors hover:border-white">
            Choose Photo
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {showDisplaySection && (
        <div className="mt-10 border-t border-white/10 pt-8">
          <h4 className="mb-6 text-sm font-semibold uppercase tracking-wide text-white/60">
            For Display
          </h4>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm text-white/70">Product Code</label>
              <input
                type="text"
                value={productCode}
                onChange={(e) => setProductCode(e.target.value)}
                className={inputClasses}
                placeholder="e.g. K-3814-0"
              />
            </div>
          </div>

          <div className="mt-6">
            <label className="mb-1 block text-sm text-white/70">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className={`${inputClasses} resize-none`}
              placeholder="Full product description shown on the product's detail page"
            />
          </div>

          <div className="mt-8">
            <label className="mb-1 block text-sm text-white/70">
              Colors
              <span className="ml-2 text-xs text-white/40">
                (Order: 1 is shown first on the site)
              </span>
            </label>
            <select
              value={colors.length}
              onChange={(e) => handleColorCountChange(Number(e.target.value))}
              className={`${selectClasses} max-w-xs`}
            >
              {Array.from({ length: MAX_COLORS + 1 }, (_, i) => i).map((count) => (
                <option key={count} value={count} className={optionClasses}>
                  {count === 0 ? "No colors" : `${count} color${count > 1 ? "s" : ""}`}
                </option>
              ))}
            </select>

            {colors.length > 0 && (
              <div className="mt-4 flex flex-col gap-4">
                {colors.map((color, index) => (
                  <div
                    key={index}
                    className="flex flex-col gap-3 rounded-lg border border-white/10 p-4 sm:flex-row sm:items-center"
                  >
                    <input
                      type="text"
                      value={color.name}
                      onChange={(e) => updateColorField(index, "name", e.target.value)}
                      className={inputClasses}
                      placeholder={`Color ${index + 1} name`}
                    />
                    <input
                      type="text"
                      value={color.code}
                      onChange={(e) => updateColorField(index, "code", e.target.value)}
                      className={`${inputClasses} sm:max-w-[11rem]`}
                      placeholder={`Color ${index + 1} code`}
                    />
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={color.order}
                      onChange={(e) => updateColorField(index, "order", e.target.value)}
                      className={`${inputClasses} sm:max-w-[6rem]`}
                      placeholder="Order"
                      aria-label={`Color ${index + 1} order`}
                      title="Order shown on the site: 1 is first"
                    />
                    <div className="flex shrink-0 items-center gap-3">
                      {color.preview ? (
                        <img
                          src={color.preview}
                          alt=""
                          className="h-14 w-14 rounded object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded border border-white/10 text-[10px] text-white/30">
                          No photo
                        </div>
                      )}
                      <label className="cursor-pointer whitespace-nowrap rounded-full border border-white/30 px-4 py-2 text-xs text-white transition-colors hover:border-white">
                        Choose Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleColorImageChange(index, e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8">
            <label className="mb-3 block text-sm text-white/70">
              Images (up to {MAX_GALLERY_IMAGES})
            </label>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {galleryImages.map((slot, index) => (
                <div
                  key={index}
                  className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-white/20 p-3"
                >
                  {slot.preview ? (
                    <img
                      src={slot.preview}
                      alt=""
                      className="h-20 w-20 rounded object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded border border-white/10 text-[10px] text-white/30">
                      Empty
                    </div>
                  )}
                  <label className="cursor-pointer text-center text-[11px] text-white/70 underline underline-offset-2 hover:text-white">
                    {slot.preview ? "Replace" : "Add"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleGalleryImageChange(index, e)}
                      className="hidden"
                    />
                  </label>
                  {slot.preview && (
                    <button
                      type="button"
                      onClick={() => clearGalleryImage(index)}
                      className="text-[11px] text-white/40 hover:text-white/70"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm text-white/70">Types</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={typeInput}
                  onChange={(e) => setTypeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addType();
                    }
                  }}
                  className={inputClasses}
                  placeholder="e.g. One-piece"
                />
                <button
                  type="button"
                  onClick={addType}
                  className="shrink-0 rounded-full border border-white/30 px-5 text-sm text-white transition-colors hover:border-white"
                >
                  Add
                </button>
              </div>
              {types.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {types.map((type, index) => (
                    <span
                      key={`${type}-${index}`}
                      className="flex items-center gap-2 border border-white/30 px-3 py-1 text-xs text-white/80"
                    >
                      {type}
                      <button
                        type="button"
                        onClick={() => removeType(index)}
                        aria-label={`Remove ${type}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm text-white/70">Sizes</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sizeInput}
                  onChange={(e) => setSizeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSize();
                    }
                  }}
                  className={inputClasses}
                  placeholder="e.g. Standard height"
                />
                <input
                  type="text"
                  value={sizeCodeInput}
                  onChange={(e) => setSizeCodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSize();
                    }
                  }}
                  className={`${inputClasses} max-w-[9rem]`}
                  placeholder="Code"
                />
                <button
                  type="button"
                  onClick={addSize}
                  className="shrink-0 rounded-full border border-white/30 px-5 text-sm text-white transition-colors hover:border-white"
                >
                  Add
                </button>
              </div>
              {sizes.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {sizes.map((size, index) => (
                    <span
                      key={`${size.name}-${index}`}
                      className="flex items-center gap-2 border border-white/30 px-3 py-1 text-xs text-white/80"
                    >
                      {size.name}
                      {size.code && <span className="text-white/50">{size.code}</span>}
                      <button
                        type="button"
                        onClick={() => removeSize(index)}
                        aria-label={`Remove ${size.name}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-8">
            <label className="mb-1 block text-sm text-white/70">Design File (PDF)</label>
            <div className="flex flex-wrap items-center gap-3">
              {designFileUrl && !designFile && (
                <a
                  href={designFileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-white underline underline-offset-2"
                >
                  Current file
                </a>
              )}
              {designFile && (
                <span className="text-sm text-white/70">{designFile.name}</span>
              )}
              <label className="cursor-pointer rounded-full border border-white/30 px-6 py-2 text-sm text-white transition-colors hover:border-white">
                {designFileUrl || designFile ? "Replace File" : "Choose File"}
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleDesignFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {showDisplaySection && (
        <div className="mt-10 border-t border-white/10 pt-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h4 className="text-sm font-semibold uppercase tracking-wide text-white/60">
              For Required Items
            </h4>
            <button
              type="button"
              onClick={addRequiredItem}
              disabled={requiredItems.length >= MAX_REQUIRED_ITEMS}
              className="rounded-full border border-white/30 px-5 py-2 text-sm text-white transition-colors hover:border-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              + Add Item
            </button>
          </div>

          {requiredItems.length === 0 && (
            <p className="text-sm text-white/40">
              No required items yet. Add items needed with this product (e.g. a seat or flush plate).
            </p>
          )}

          <div className="flex flex-col gap-6">
            {requiredItems.map((item, itemIndex) => (
              <div key={itemIndex} className="rounded-xl border border-white/10 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm font-medium text-white">Item {itemIndex + 1}</p>
                  <button
                    type="button"
                    onClick={() => removeRequiredItem(itemIndex)}
                    className="text-xs text-red-300 transition-colors hover:text-red-200"
                  >
                    Remove Item
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm text-white/70">Item Name</label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateRequiredItemField(itemIndex, "name", e.target.value)}
                      className={inputClasses}
                      placeholder="e.g. Elongated bidet toilet seat"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-white/70">Product Code</label>
                    <input
                      type="text"
                      value={item.productCode}
                      onChange={(e) =>
                        updateRequiredItemField(itemIndex, "productCode", e.target.value)
                      }
                      className={inputClasses}
                      placeholder="e.g. K-8297-0"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-white/70">Color/Finish</label>
                    <input
                      type="text"
                      value={item.color}
                      onChange={(e) => updateRequiredItemField(itemIndex, "color", e.target.value)}
                      className={inputClasses}
                      placeholder="e.g. White"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-white/70">Qty</label>
                    <input
                      type="text"
                      value={item.quantity}
                      onChange={(e) =>
                        updateRequiredItemField(itemIndex, "quantity", e.target.value)
                      }
                      className={inputClasses}
                      placeholder="e.g. 1"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="mb-1 block text-sm text-white/70">Description</label>
                  <textarea
                    value={item.description}
                    onChange={(e) =>
                      updateRequiredItemField(itemIndex, "description", e.target.value)
                    }
                    rows={3}
                    className={`${inputClasses} resize-none`}
                    placeholder="Details shown in the item's popup on the product page"
                  />
                </div>

                <div className="mt-4">
                  <label className="mb-3 block text-sm text-white/70">
                    Images (up to {MAX_REQUIRED_ITEM_IMAGES})
                  </label>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {item.images.map((slot, slotIndex) => (
                      <div
                        key={slotIndex}
                        className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-white/20 p-3"
                      >
                        {slot.preview ? (
                          <img src={slot.preview} alt="" className="h-20 w-20 rounded object-cover" />
                        ) : (
                          <div className="flex h-20 w-20 items-center justify-center rounded border border-white/10 text-[10px] text-white/30">
                            Empty
                          </div>
                        )}
                        <label className="cursor-pointer text-center text-[11px] text-white/70 underline underline-offset-2 hover:text-white">
                          {slot.preview ? "Replace" : "Add"}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleRequiredItemImageChange(itemIndex, slotIndex, e)}
                            className="hidden"
                          />
                        </label>
                        {slot.preview && (
                          <button
                            type="button"
                            onClick={() =>
                              setRequiredItemImage(itemIndex, slotIndex, { file: null, preview: null })
                            }
                            className="text-[11px] text-white/40 hover:text-white/70"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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

export default ProductManager;
