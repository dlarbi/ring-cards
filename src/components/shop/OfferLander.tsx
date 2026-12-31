"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Image, { type StaticImageData } from "next/image";
import { useRouter } from "next/navigation";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { List, ListItem } from "@astryxdesign/core/List";
import { Lightbox } from "@astryxdesign/core/Lightbox";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Link } from "@astryxdesign/core/Link";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { collectionPickCount, type LanderConfig } from "@/data/landers";
import { PRODUCTS_PATH } from "@/data/products";
import { formatPrice, framedAlt, posterFor, posterRatio, type Poster } from "@/data/posters";
import { WALL_MOUNT_PHOTOS } from "@/data/wall-mount-media";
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

type StageShot = {
  key: string;
  image: StaticImageData;
  width: number;
  height: number;
  alt: string;
  thumbLabel: string;
  caption: string;
  hasBlur: boolean;
};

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

/** Keep the collapsed strip short, but always show the current selection(s). */
function visibleCoverIds(
  posters: readonly Poster[],
  selectedIds: readonly string[],
  limit: number,
  expanded: boolean,
): string[] {
  if (expanded || posters.length <= limit) return posters.map(poster => poster.id);
  const selected = selectedIds.filter(id => posters.some(poster => poster.id === id));
  const out: string[] = [];
  for (const id of selected) {
    if (!out.includes(id)) out.push(id);
  }
  for (const poster of posters) {
    if (out.length >= limit) break;
    if (!out.includes(poster.id)) out.push(poster.id);
  }
  return out;
}

export function OfferLander({ lander }: { lander: LanderConfig }) {
  const router = useRouter();
  const pickerLabelId = useId();
  const mediaLabelId = useId();
  const { addToBag, replaceBag, setOfferClaim, setBagOpen } = useShop();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const buyRef = useRef<HTMLDivElement>(null);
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
  const [coversExpanded, setCoversExpanded] = useState(false);
  const [isLightboxOpen, setLightboxOpen] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);
  const pickerGridId = `${pickerLabelId}-grid`;
  const isWallMount = lander.frameId === "wall_mount";
  const showFramed = lander.frameId === "framed";
  const active = posterFor(focusId) ?? posters[0];
  const analyticsCtx = { trafficType: "commercial" as const, offerId: lander.offerId };
  const selectionReady = lander.kind === "collection" ? selectedIds.length === pickCount : selectedIds.length === 1;
  const selectedSet = new Set(selectedIds);
  const stickyCtaLabel = lander.kind === "collection" ? "Add the set" : "Add to bag";
  const stickyDetail = `${formatPrice(lander.targetPrice)} · plus shipping`;

  const stageShots: StageShot[] = useMemo(() => {
    if (!active) return [];
    if (isWallMount) {
      const cover: StageShot = {
        key: "cover",
        image: active.image,
        width: active.image.width,
        height: active.image.height,
        alt: active.alt,
        thumbLabel: "Your cover",
        caption: `${active.title} · ${active.place} · ${active.date}`,
        hasBlur: true,
      };
      return [
        ...WALL_MOUNT_PHOTOS.map(
          (photo): StageShot => ({
            key: photo.id,
            image: photo.image,
            width: photo.image.width,
            height: photo.image.height,
            alt: photo.alt,
            thumbLabel: photo.label,
            caption: photo.caption,
            hasBlur: true,
          }),
        ),
        cover,
      ];
    }
    const lead = showFramed ? active.framedImage : active.image;
    return [
      {
        key: "print",
        image: lead,
        width: lead.width,
        height: lead.height,
        alt: showFramed ? framedAlt(active) : active.alt,
        thumbLabel: showFramed ? "Framed print" : "Print",
        caption: showFramed
          ? `${active.title} in a black wood frame`
          : `${active.title} · ${active.place} · ${active.date}`,
        hasBlur: true,
      },
    ];
  }, [active, isWallMount, showFramed]);

  const [shotKey, setShotKey] = useState(stageShots[0]?.key ?? "wall-hang");
  useEffect(() => {
    if (!stageShots.some(shot => shot.key === shotKey)) {
      setShotKey(stageShots[0]?.key ?? "wall-hang");
    }
  }, [stageShots, shotKey]);

  const shotIndex = Math.max(
    0,
    stageShots.findIndex(shot => shot.key === shotKey),
  );
  const shot = stageShots[shotIndex] ?? stageShots[0];
  const stageRatio = isWallMount
    ? WALL_MOUNT_PHOTOS[0]!.image.width / WALL_MOUNT_PHOTOS[0]!.image.height
    : active
      ? posterRatio(active)
      : 2 / 3;

  const collapsedLimit = Math.max(cols * 2, pickCount + cols);
  const visibleIds = visibleCoverIds(posters, selectedIds, collapsedLimit, coversExpanded);
  const visiblePosters = visibleIds
    .map(id => posters.find(poster => poster.id === id))
    .filter((poster): poster is Poster => Boolean(poster));
  const hiddenCoverCount = Math.max(0, posters.length - visiblePosters.length);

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

  useEffect(() => {
    if (!isMobile || !buyRef.current) return;
    const node = buyRef.current;
    const observer = new IntersectionObserver(([entry]) => setStickyVisible(!entry.isIntersecting), {
      threshold: 0,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [isMobile]);

  // Same sticky-buy height publish as print PDPs so page padding clears the bar.
  useEffect(() => {
    const root = document.documentElement;
    if (!isMobile || !stickyVisible) {
      root.style.removeProperty("--sticky-buy-height");
      root.removeAttribute("data-pdp-sticky-buy");
      return;
    }
    const node = document.querySelector(`.${styles.stickyBuy}`) as HTMLElement | null;
    if (!node) return;
    const publish = () => {
      root.style.setProperty("--sticky-buy-height", `${node.offsetHeight}px`);
      root.setAttribute("data-pdp-sticky-buy", "1");
    };
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(node);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--sticky-buy-height");
      root.removeAttribute("data-pdp-sticky-buy");
    };
  }, [isMobile, stickyVisible]);

  const selectSingle = (id: string) => {
    if (id === selectedIds[0]) {
      setFocusId(id);
      if (isWallMount) setShotKey("cover");
      return;
    }
    setSelectedIds([id]);
    setFocusId(id);
    if (isWallMount) setShotKey("cover");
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

  const onKeyNav = (index: number, event: KeyboardEvent<HTMLButtonElement>, idList: string[]) => {
    const key = event.key;
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return;
    event.preventDefault();
    let next = index;
    if (key === "ArrowRight") next = (index + 1) % idList.length;
    if (key === "ArrowLeft") next = (index - 1 + idList.length) % idList.length;
    if (key === "ArrowDown") next = Math.min(idList.length - 1, index + cols);
    if (key === "ArrowUp") next = Math.max(0, index - cols);
    if (key === "Home") next = 0;
    if (key === "End") next = idList.length - 1;
    const posterId = idList[next];
    if (!posterId) return;
    setFocusId(posterId);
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
      : isWallMount
        ? "Pick any cover. The wall mount fits every 13 × 19″ print."
        : "Pick any cover from the catalog";

  if (!active || !shot) return null;

  return (
    <HStack as="main" justify="center" className={styles.offerLander}>
      <VStack width="100%" maxWidth={1100} paddingInline={4} paddingBlockStart={6} paddingBlockEnd={10} gap={8}>
        <Grid columns={{ minWidth: 300, max: 2 }} columnGap={10} rowGap={8} align="start">
          <VStack className={styles.offerStage} gap={4}>
            <VStack gap={3}>
              <ClickableCard
                label={`Zoom into ${shot.alt}`}
                padding={0}
                variant="transparent"
                onClick={() => setLightboxOpen(true)}
                className={styles.offerHeroFrame}
              >
                <AspectRatio ratio={stageRatio} fit="contain">
                  <Image
                    key={shot.key}
                    src={shot.image}
                    alt={shot.alt}
                    fill
                    priority
                    placeholder={shot.hasBlur ? "blur" : "empty"}
                    sizes="(min-width: 900px) min(48vw, 540px), 92vw"
                    className={styles.offerHeroImageContain}
                  />
                </AspectRatio>
              </ClickableCard>

              {stageShots.length > 1 ? (
                <VStack gap={2}>
                  <HStack justify="between" vAlign="center" wrap="wrap" gap={2}>
                    <Text type="supporting" weight="semibold" id={mediaLabelId}>
                      Wall mount shots
                    </Text>
                    <Text type="supporting" color="secondary">
                      Tap to zoom
                    </Text>
                  </HStack>
                  <HStack
                    gap={2}
                    wrap="wrap"
                    role="radiogroup"
                    aria-labelledby={mediaLabelId}
                    className={styles.offerMediaThumbs}
                  >
                    {stageShots.map(item => {
                      const selected = item.key === shot.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={item.thumbLabel}
                          className={`${styles.offerMediaThumb} ${selected ? styles.offerMediaThumbSelected : ""}`}
                          onClick={() => setShotKey(item.key)}
                        >
                          <AspectRatio ratio={item.width / item.height} fit="contain">
                            <Image
                              src={item.image}
                              alt=""
                              fill
                              placeholder={item.hasBlur ? "blur" : "empty"}
                              sizes="72px"
                              className={styles.offerHeroImageContain}
                            />
                          </AspectRatio>
                        </button>
                      );
                    })}
                  </HStack>
                  <Text type="supporting" color="secondary" textWrap="pretty">
                    {shot.caption}
                  </Text>
                </VStack>
              ) : null}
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
                className={styles.offerPickerGridCompact}
              >
                <Grid columns={{ minWidth: 72, max: 6 }} gap={2}>
                  {visiblePosters.map((poster, index) => {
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
                          onKeyNav(
                            index,
                            event,
                            visiblePosters.map(item => item.id),
                          );
                        }}
                      />
                    );
                  })}
                </Grid>
              </VStack>
              {hiddenCoverCount > 0 || coversExpanded ? (
                <HStack>
                  <Button
                    label={
                      coversExpanded
                        ? "Show fewer covers"
                        : `View more · ${hiddenCoverCount} more`
                    }
                    variant="secondary"
                    size="sm"
                    onClick={() => setCoversExpanded(open => !open)}
                  />
                </HStack>
              ) : null}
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
            <Text type="supporting" className={styles.fadeUp}>
              <Link href="/" hasUnderline type="supporting">
                Home
              </Link>
              {" · "}
              <Link href={PRODUCTS_PATH} hasUnderline type="supporting">
                Products
              </Link>
              {" · "}
              <Text as="span" type="supporting" color="secondary">
                {lander.headline}
              </Text>
            </Text>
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
              <VStack gap={2} ref={buyRef}>
                <Button
                  label={busy ? "Adding…" : lander.cta}
                  variant="primary"
                  size="lg"
                  width="100%"
                  isDisabled={busy || !selectionReady}
                  onClick={lander.kind === "collection" ? handleCollectionAdd : handleSingleAdd}
                />
                {lander.kind === "single" ? (
                  <Text type="supporting" color="secondary">
                    {active.title} · {active.place} · {active.date}
                    {isWallMount ? " · with wall mount" : ""}
                  </Text>
                ) : (
                  <Text type="supporting" color="secondary">
                    {selectionReady
                      ? "One tap adds your three covers and opens checkout."
                      : `Select ${pickCount - selectedIds.length} more cover${pickCount - selectedIds.length === 1 ? "" : "s"} to continue.`}
                  </Text>
                )}
              </VStack>
            </VStack>

            <List hasDividers edge="flush">
              {lander.includes.map(item => (
                <ListItem key={item} itemKey={item} label={item} />
              ))}
            </List>

            {isWallMount ? (
              <VStack gap={3} className={styles.offerStory}>
                <Heading level={2}>How the wall mount works</Heading>
                <List hasDividers edge="flush">
                  <ListItem
                    itemKey="clip"
                    label="Clip the print between magnetic wooden bars at the top and bottom."
                  />
                  <ListItem itemKey="hang" label="Hang the cord from one nail or hook." />
                  <ListItem
                    itemKey="swap"
                    label="Swap covers later. The same mount fits every 13 × 19″ Ring Cards print."
                  />
                </List>
              </VStack>
            ) : null}
          </VStack>
        </Grid>
      </VStack>

      {isLightboxOpen ? (
        <Lightbox
          isOpen={isLightboxOpen}
          onOpenChange={setLightboxOpen}
          hasZoom
          media={stageShots.map(item => ({
            src: item.image.src,
            alt: item.alt,
            caption: item.caption,
          }))}
          index={shotIndex}
          onIndexChange={index => setShotKey(stageShots[index]?.key ?? shot.key)}
        />
      ) : null}

      {isMobile && stickyVisible ? (
        <HStack className={styles.stickyBuy} gap={3} vAlign="center" justify="between">
          <VStack gap={0.5} width="100%">
            <Text weight="semibold">{lander.kind === "single" ? active.title : lander.headline}</Text>
            <Text type="supporting" color="secondary">
              {stickyDetail}
            </Text>
          </VStack>
          <Button
            label={busy ? "Adding…" : stickyCtaLabel}
            variant="primary"
            size="md"
            isDisabled={busy || !selectionReady}
            onClick={lander.kind === "collection" ? handleCollectionAdd : handleSingleAdd}
          />
        </HStack>
      ) : null}
    </HStack>
  );
}
