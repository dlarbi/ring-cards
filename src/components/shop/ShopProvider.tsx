"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import { MAX_QUANTITY, type BagLine } from "@/data/checkout";
import { FINISHES, FRAMES, POSTERS, SIZES, priceFor, type FinishId, type FrameId, type SizeId } from "@/data/posters";

export { MAX_QUANTITY, type BagLine };
// v2: lines now carry a finish and a frame, so the older flat shape is dropped on load.
const STORAGE_KEY = "ring-cards.bag.v2";

/** Identifies a line by every option that changes its price. */
type LineKey = { posterId: string; sizeId: SizeId; finishId: FinishId; frameId: FrameId };

type BagState = { lines: BagLine[]; isLoaded: boolean };

type BagAction =
  | { type: "load"; lines: BagLine[] }
  | { type: "add"; line: BagLine }
  | { type: "set"; key: LineKey; quantity: number }
  | { type: "remove"; key: LineKey }
  | { type: "clear" };

const clampQuantity = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.round(quantity)));
const sameLine = (line: BagLine, key: LineKey) =>
  line.posterId === key.posterId &&
  line.sizeId === key.sizeId &&
  line.finishId === key.finishId &&
  line.frameId === key.frameId;

function linesReducer(lines: BagLine[], action: Exclude<BagAction, { type: "load" }>): BagLine[] {
  switch (action.type) {
    case "add": {
      const { quantity, ...key } = action.line;
      const existing = lines.find(line => sameLine(line, key));
      if (!existing) return [...lines, { ...key, quantity: clampQuantity(quantity) }];
      return lines.map(line =>
        line === existing ? { ...line, quantity: clampQuantity(line.quantity + quantity) } : line,
      );
    }
    case "set":
      return lines.map(line =>
        sameLine(line, action.key) ? { ...line, quantity: clampQuantity(action.quantity) } : line,
      );
    case "remove":
      return lines.filter(line => !sameLine(line, action.key));
    case "clear":
      return [];
  }
}

function bagReducer(state: BagState, action: BagAction): BagState {
  if (action.type === "load") {
    // Storage is read once; a second read (Strict Mode re-runs effects) would count every line twice.
    if (state.isLoaded) return state;
    // Anything added before storage was read stays in the bag.
    const lines = state.lines.reduce(
      (merged, line) => linesReducer(merged, { type: "add", line }),
      action.lines,
    );
    return { lines, isLoaded: true };
  }
  return { ...state, lines: linesReducer(state.lines, action) };
}

function readStoredBag(): BagLine[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (line): line is BagLine =>
          POSTERS.some(poster => poster.id === line?.posterId) &&
          SIZES.some(size => size.id === line?.sizeId) &&
          FINISHES.some(finish => finish.id === line?.finishId) &&
          FRAMES.some(frame => frame.id === line?.frameId) &&
          Number.isFinite(line?.quantity),
      )
      .map(line => ({ ...line, quantity: clampQuantity(line.quantity) }));
  } catch {
    return [];
  }
}

type ShopContextValue = {
  /** True once the saved bag has been read, so count changes after it are the visitor's own. */
  isReady: boolean;
  lines: BagLine[];
  itemCount: number;
  subtotal: number;
  addToBag: (line: BagLine) => void;
  setQuantity: (key: LineKey, quantity: number) => void;
  removeFromBag: (key: LineKey) => void;
  clearBag: () => void;
  activePosterId: string | null;
  openPoster: (posterId: string) => void;
  closePoster: () => void;
  isBagOpen: boolean;
  setBagOpen: (isOpen: boolean) => void;
};

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [{ lines, isLoaded }, dispatch] = useReducer(bagReducer, { lines: [], isLoaded: false });
  const [activePosterId, setActivePosterId] = useState<string | null>(null);
  const [isBagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    dispatch({ type: "load", lines: readStoredBag() });
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Private browsing can refuse storage; the bag still works for this visit.
    }
  }, [isLoaded, lines]);

  const addToBag = useCallback((line: BagLine) => dispatch({ type: "add", line }), []);
  const setQuantity = useCallback((key: LineKey, quantity: number) => dispatch({ type: "set", key, quantity }), []);
  const removeFromBag = useCallback((key: LineKey) => dispatch({ type: "remove", key }), []);
  const clearBag = useCallback(() => dispatch({ type: "clear" }), []);
  const openPoster = useCallback((posterId: string) => setActivePosterId(posterId), []);
  const closePoster = useCallback(() => setActivePosterId(null), []);

  const value = useMemo<ShopContextValue>(
    () => ({
      isReady: isLoaded,
      lines,
      itemCount: lines.reduce((total, line) => total + line.quantity, 0),
      subtotal: lines.reduce((total, line) => total + priceFor(line.sizeId, line.finishId, line.frameId) * line.quantity, 0),
      addToBag,
      setQuantity,
      removeFromBag,
      clearBag,
      activePosterId,
      openPoster,
      closePoster,
      isBagOpen,
      setBagOpen,
    }),
    [isLoaded, lines, addToBag, setQuantity, removeFromBag, clearBag, activePosterId, openPoster, closePoster, isBagOpen],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop must be used inside <ShopProvider>");
  return context;
}
