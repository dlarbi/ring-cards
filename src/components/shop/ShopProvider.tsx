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
import { POSTERS, SIZES, priceFor, type SizeId } from "@/data/posters";

export { MAX_QUANTITY, type BagLine };
const STORAGE_KEY = "ring-cards.bag.v1";

type BagState = { lines: BagLine[]; isLoaded: boolean };

type BagAction =
  | { type: "load"; lines: BagLine[] }
  | { type: "add"; line: BagLine }
  | { type: "set"; posterId: string; sizeId: SizeId; quantity: number }
  | { type: "remove"; posterId: string; sizeId: SizeId }
  | { type: "clear" };

const clampQuantity = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.round(quantity)));
const sameLine = (line: BagLine, posterId: string, sizeId: SizeId) =>
  line.posterId === posterId && line.sizeId === sizeId;

function linesReducer(lines: BagLine[], action: Exclude<BagAction, { type: "load" }>): BagLine[] {
  switch (action.type) {
    case "add": {
      const { posterId, sizeId, quantity } = action.line;
      const existing = lines.find(line => sameLine(line, posterId, sizeId));
      if (!existing) return [...lines, { posterId, sizeId, quantity: clampQuantity(quantity) }];
      return lines.map(line =>
        line === existing ? { ...line, quantity: clampQuantity(line.quantity + quantity) } : line,
      );
    }
    case "set":
      return lines.map(line =>
        sameLine(line, action.posterId, action.sizeId) ? { ...line, quantity: clampQuantity(action.quantity) } : line,
      );
    case "remove":
      return lines.filter(line => !sameLine(line, action.posterId, action.sizeId));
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
  setQuantity: (posterId: string, sizeId: SizeId, quantity: number) => void;
  removeFromBag: (posterId: string, sizeId: SizeId) => void;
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
  const setQuantity = useCallback(
    (posterId: string, sizeId: SizeId, quantity: number) => dispatch({ type: "set", posterId, sizeId, quantity }),
    [],
  );
  const removeFromBag = useCallback(
    (posterId: string, sizeId: SizeId) => dispatch({ type: "remove", posterId, sizeId }),
    [],
  );
  const clearBag = useCallback(() => dispatch({ type: "clear" }), []);
  const openPoster = useCallback((posterId: string) => setActivePosterId(posterId), []);
  const closePoster = useCallback(() => setActivePosterId(null), []);

  const value = useMemo<ShopContextValue>(
    () => ({
      isReady: isLoaded,
      lines,
      itemCount: lines.reduce((total, line) => total + line.quantity, 0),
      subtotal: lines.reduce((total, line) => total + priceFor(line.sizeId) * line.quantity, 0),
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
