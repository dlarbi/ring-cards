"use client";

import { useEffect, useId, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { List, ListItem } from "@astryxdesign/core/List";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { collectionPickCount, type LanderConfig } from "@/data/landers";
import { formatPrice, framedAlt, posterFor, posterRatio, type Poster } from "@/data/posters";
import {
  trackAddToCart,
  trackAddToCartLines,
  trackOfferView,
  trackSelectItem,
} from "@/lib/analytics";
import { requestCollectionLanderQuote, saveActiveOfferClaim } from "./offersClient";
import { useShop } from "./ShopProvider";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

function rememberOfferId(offerId: string) {
  try {
    window.sessionStorage.setItem("ring-cards.active-offer-id", offerId);
  } catch {
    // ignore
  }
}

function CoverThumb({
  poster,
  framed,
  selected,
  pickIndex,
  tabIndex,
  multi,
  onSelect,
  onKeyNav,
}: {
  poster: Poster;
  framed: boolean;
  selected: boolean;
  pickIndex?: number;
  tabIndex: number;
  multi: boolean;
  onSelect: () => void;
  onKeyNav: (event: KeyboardEvent<HTMLButtonElement>) => void;
}) {
  const image = framed ? poster.framedImage : poster.image;
  const alt = framed ? framedAlt(poster) : poster.alt;
  return (
    <button
      type="button"
      className={styles.offerThumbButton}
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      aria-label={
        pickIndex
          ? `${poster.title}, pick ${pickIndex} of set`
          : selected
            ? `${poster.title}, selected`
            : poster.title
      }
      tabIndex={tabIndex}
      onClick={onSelect}
      onKeyDown={onKeyNav}
    >
      <Card padding={0} className={`${styles.coverFrame} ${selected ? styles.offerCoverSelected : ""}`}>
        <AspectRatio ratio={posterRatio(poster)} fit="cover">
          <Image src={image} alt={alt} fill placeholder="blur" sizes="110px" />
        </AspectRatio>
        {pickIndex ? (
          <Text as="span" type="supporting" weight="bold" className={styles.offerPickMark} aria-hidden>
            {pickIndex}
          </Text>
        ) : null}
      </Card>
    </button>
  );
}

export function OfferLander({ lander }: { lander: LanderConfig }) {
  const router = useRouter();
  const pickerLabelId = useId();
  const { addToBag, replaceBag, setOfferClaim, setBagOpen } = useShop();
  const posters = lander.posterIds.map(id => posterFor(id)).filter((p): p is Poster => Boolean(p));
  const pickCount = lander.kind === "collection" ? collectionPickCount(lander) : 1;
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    lander.kind === "collection"
      ? [...(lander.defaultPosterIds ?? lander.posterIds.slice(0, pickCount))]
      : [lander.defaultPosterId],
  );
  const [focusId, setFocusId] = useState(selectedIds[0] ?? lander.defaultPosterId);
  const [busy, setBusy] = useState(false);
  const [cols, setCols] = useState(4);
  const pickerGridId = `${pickerLabelId}-grid`;

  const showFramed = lander.frameId === "framed";
  const active = posterFor(focusId) ?? posters[0];
  const heroImage = showFramed ? active.framedImage : active.image;
  const heroAlt = showFramed ? framedAlt(active) : active.alt;
  const analyticsCtx = { trafficType: "commercial" as const, offerId: lander.offerId };
  const selectionReady = lander.kind === "collection" ? selectedIds.length === pickCount : selectedIds.length === 1;
  const selectedSet = new Set(selectedIds);

  useEffect(() => {
    const syncCols = () => {
      const width = window.innerWidth;
      if (width >= 900) setCols(6);
      else if (width >= 700) setCols(5);
      else if (width >= 480) setCols(4);
      else setCols(3);
    };
    syncCols();
    window.addEventListener("resize", syncCols);
    return () => window.removeEventListener("resize", syncCols);
  }, []);

  useEffect(() => {
    rememberOfferId(lander.offerId);
    const items =
      lander.kind === "collection"
        ? selectedIds.map(id => ({
            posterId: id,
            sizeId: lander.sizeId,
            finishId: lander.finishId,
            frameId: lander.frameId,
            quantity: 1,
          }))
        : [
            {
              posterId: selectedIds[0] ?? lander.defaultPosterId,
              sizeId: lander.sizeId,
              finishId: lander.finishId,
              frameId: lander.frameId,
              quantity: 1,
            },
          ];
    trackOfferView({
      offerId: lander.offerId,
      slug: lander.slug,
      value: lander.targetPrice,
      items,
    });
    // Intentionally once per lander mount; selection changes use select_item.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lander]);

  const selectSingle = (id: string) => {
    if (id === selectedIds[0]) {
      setFocusId(id);
      return;
    }
    setSelectedIds([id]);
    setFocusId(id);
    trackSelectItem(
      {
        posterId: id,
        sizeId: lander.sizeId,
        finishId: lander.finishId,
        frameId: lander.frameId,
      },
      { ...analyticsCtx, listId: lander.offerId, listName: lander.headline },
    );
  };

  const toggleCollection = (id: string) => {
    setFocusId(id);
    setSelectedIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id);
      }
      if (prev.length >= pickCount) {
        return [...prev.slice(1), id];
      }
      const next = [...prev, id];
      trackSelectItem(
        {
          posterId: id,
          sizeId: lander.sizeId,
          finishId: lander.finishId,
          frameId: lander.frameId,
        },
        { ...analyticsCtx, listId: lander.offerId, listName: lander.headline },
      );
      return next;
    });
  };

  const onKeyNav = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    const key = event.key;
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return;
    event.preventDefault();
    let next = index;
    if (key === "ArrowRight") next = (index + 1) % posters.length;
    if (key === "ArrowLeft") next = (index - 1 + posters.length) % posters.length;
    if (key === "ArrowDown") next = Math.min(posters.length - 1, index + cols);
    if (key === "ArrowUp") next = Math.max(0, index - cols);
    if (key === "Home") next = 0;
    if (key === "End") next = posters.length - 1;
    const poster = posters[next];
    if (!poster) return;
    setFocusId(poster.id);
    const root = document.getElementById(pickerGridId);
    const buttons = root?.querySelectorAll<HTMLButtonElement>('[role="radio"], [role="checkbox"]');
    buttons?.[next]?.focus();
  };

  const handleSingleAdd = () => {
    const posterId = selectedIds[0];
    if (!posterId) return;
    const line = {
      posterId,
      sizeId: lander.sizeId,
      finishId: lander.finishId,
      frameId: lander.frameId,
      quantity: 1,
    };
    addToBag(line);
    trackAddToCart(line, analyticsCtx);
    setBagOpen(true);
  };

  const handleCollectionAdd = async () => {
    if (selectedIds.length !== pickCount) return;
    setBusy(true);
    try {
      const claim = await requestCollectionLanderQuote(lander.slug, selectedIds);
      if (!claim) return;
      const lines = selectedIds.map(id => ({
        posterId: id,
        sizeId: lander.sizeId,
        finishId: lander.finishId,
        frameId: lander.frameId,
        quantity: 1,
      }));
      replaceBag(lines);
      saveActiveOfferClaim(claim);
      setOfferClaim(claim);
      trackAddToCartLines(lines, lander.targetPrice, analyticsCtx);
      router.push("/checkout");
    } finally {
      setBusy(false);
    }
  };

  const pickerHint =
    lander.kind === "collection"
      ? selectedIds.length === pickCount
        ? `${pickCount} covers selected. Tap a cover to swap one in.`
        : `Pick ${pickCount} covers · ${selectedIds.length} of ${pickCount} selected`
      : "Pick any cover from the catalog";

  return (
    <HStack as="main" justify="center" className={styles.offerLander}>
      <VStack width="100%" maxWidth={1100} paddingInline={4} paddingBlockStart={6} paddingBlockEnd={10} gap={8}>
        <Grid columns={{ minWidth: 300, max: 2 }} columnGap={10} rowGap={8} align="start">
          <VStack className={styles.offerStage} gap={4}>
            <VStack className={styles.offerHeroFrame}>
              <AspectRatio ratio={posterRatio(active)} fit="cover">
                <Image
                  src={heroImage}
                  alt={heroAlt}
                  fill
                  priority
                  placeholder="blur"
                  sizes="(min-width: 900px) min(48vw, 540px), 92vw"
                  className={styles.offerHeroImage}
                />
              </AspectRatio>
            </VStack>

            {lander.kind === "collection" ? (
              <VStack gap={2}>
                <Text type="supporting" weight="semibold" id={`${pickerLabelId}-slots`}>
                  Your set
                </Text>
                <Grid columns={3} gap={3} aria-labelledby={`${pickerLabelId}-slots`}>
                  {Array.from({ length: pickCount }, (_, slot) => {
                    const id = selectedIds[slot];
                    const poster = id ? posterFor(id) : undefined;
                    return (
                      <Card
                        key={`slot-${slot}`}
                        padding={0}
                        className={`${styles.coverFrame} ${poster ? styles.offerSlotFilled : styles.offerSlotEmpty}`}
                      >
                        {poster ? (
                          <button
                            type="button"
                            className={styles.offerThumbButton}
                            aria-label={`${poster.title}, remove from set`}
                            onClick={() => toggleCollection(poster.id)}
                          >
                            <AspectRatio ratio={posterRatio(poster)} fit="cover">
                              <Image
                                src={poster.image}
                                alt={poster.alt}
                                fill
                                placeholder="blur"
                                sizes="30vw"
                              />
                            </AspectRatio>
                            <Text as="span" type="supporting" weight="bold" className={styles.offerPickMark} aria-hidden>
                              {slot + 1}
                            </Text>
                          </button>
                        ) : (
                          <AspectRatio ratio={2 / 3} fit="cover">
                            <HStack height="100%" justify="center" vAlign="center" padding={2}>
                              <Text type="supporting" color="secondary">
                                Cover {slot + 1}
                              </Text>
                            </HStack>
                          </AspectRatio>
                        )}
                      </Card>
                    );
                  })}
                </Grid>
              </VStack>
            ) : null}

            <VStack gap={2} className={styles.offerPicker}>
              <HStack justify="between" vAlign="center" wrap="wrap" gap={2}>
                <Text type="supporting" weight="semibold" id={pickerLabelId}>
                  {lander.kind === "collection" ? "Choose three covers" : "Choose a cover"}
                </Text>
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  {posters.length} covers
                </Text>
              </HStack>
              <Text type="supporting" color="secondary">
                {pickerHint}
              </Text>
              <VStack
                id={pickerGridId}
                gap={0}
                role={lander.kind === "collection" ? "group" : "radiogroup"}
                aria-labelledby={pickerLabelId}
                className={styles.offerPickerGrid}
              >
                <Grid columns={{ minWidth: 72, max: 6 }} gap={2}>
                  {posters.map((poster, index) => {
                    const selected = selectedSet.has(poster.id);
                    const pickIndex = selected ? selectedIds.indexOf(poster.id) + 1 : undefined;
                    const isFocus = poster.id === focusId;
                    return (
                      <CoverThumb
                        key={poster.id}
                        poster={poster}
                        framed={showFramed}
                        selected={selected}
                        pickIndex={lander.kind === "collection" ? pickIndex : undefined}
                        tabIndex={isFocus ? 0 : -1}
                        multi={lander.kind === "collection"}
                        onSelect={() =>
                          lander.kind === "collection" ? toggleCollection(poster.id) : selectSingle(poster.id)
                        }
                        onKeyNav={event => {
                          if (event.key === " " || event.key === "Enter") {
                            event.preventDefault();
                            if (lander.kind === "collection") toggleCollection(poster.id);
                            else selectSingle(poster.id);
                            return;
                          }
                          onKeyNav(index, event);
                        }}
                      />
                    );
                  })}
                </Grid>
              </VStack>
              <VisuallyHidden as="p">
                <Text as="span" aria-live="polite">
                  {lander.kind === "collection"
                    ? `${selectedIds.length} of ${pickCount} covers selected`
                    : `${active.title} selected`}
                </Text>
              </VisuallyHidden>
            </VStack>
          </VStack>

          <VStack gap={5} className={styles.offerCopy}>
            <Text as="div" type="label" weight="semibold" className={`${styles.kicker} ${styles.fadeUp}`}>
              <Thai>ข้อเสนอ</Thai> ·{" "}
              <Text as="span" type="inherit" className={styles.tracked}>
                {lander.kicker}
              </Text>
            </Text>

            <Text as="p" type="inherit" display="block" className={styles.wordmark}>
              <Text as="span" type="inherit" className={styles.wordLine}>
                Ring
              </Text>
              <Text as="span" type="inherit" className={`${styles.wordLine} ${styles.wordAccent}`}>
                Cards
              </Text>
            </Text>

            <VStack gap={3} className={styles.fadeUp}>
              <Heading level={1} textWrap="balance">
                {lander.headline}
              </Heading>
              <Text type="large" textWrap="pretty">
                {lander.subhead}
              </Text>
              <HStack gap={2} vAlign="end" wrap="wrap">
                <Text type="display-2" weight="bold" hasTabularNumbers>
                  {formatPrice(lander.targetPrice)}
                </Text>
                {lander.listPrice > lander.targetPrice ? (
                  <Text color="secondary" hasTabularNumbers>
                    list {formatPrice(lander.listPrice)}
                  </Text>
                ) : null}
              </HStack>
              <Text type="supporting" color="secondary">
                {lander.shippingBlurb}
              </Text>
              <Button
                label={busy ? "Adding…" : lander.cta}
                variant="primary"
                size="lg"
                isDisabled={busy || !selectionReady}
                onClick={lander.kind === "collection" ? handleCollectionAdd : handleSingleAdd}
              />
              {lander.kind === "single" ? (
                <Text type="supporting" color="secondary">
                  {active.title} · {active.place} · {active.date}
                </Text>
              ) : (
                <Text type="supporting" color="secondary">
                  {selectionReady
                    ? "One tap adds your three covers and opens checkout."
                    : `Select ${pickCount - selectedIds.length} more cover${pickCount - selectedIds.length === 1 ? "" : "s"} to continue.`}
                </Text>
              )}
            </VStack>

            <List hasDividers edge="flush">
              {lander.includes.map(item => (
                <ListItem key={item} itemKey={item} label={item} />
              ))}
            </List>
          </VStack>
        </Grid>
      </VStack>
    </HStack>
  );
}
