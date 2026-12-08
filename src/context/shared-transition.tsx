import { Image } from "expo-image";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Dimensions, StyleSheet, type View } from "react-native";
import Animated, {
    Easing, Extrapolation, interpolate, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withTiming,
    type SharedValue,
} from "react-native-reanimated";

export const DETAIL_IMAGE_HEIGHT = 350;

type Rect = { x: number; y: number; width: number; height: number };
type ImageSource = string | number;
type Transition = { source: ImageSource; from: Rect; width: number; cardOpacity: SharedValue<number>; open: () => void };
type StartTransition = (source: ImageSource | null, image: View | null, cardOpacity: SharedValue<number>, open: () => void) => void;

const SharedTransitionContext = createContext<{
    start: StartTransition;
    progress: SharedValue<number>;
    onHeroLayout: () => void;
} | null>(null);
const TransitionActiveContext = createContext(false);
const IMAGE_WAIT_MS = 150;
const HERO_LAYOUT_WAIT_MS = 300;
const DURATION_MS = 400;
const CLEANUP_DELAY_MS = DURATION_MS + 50;
const ARRIVAL = 0.76;
const FADE_START = 0.82;
const easeMovement = Easing.inOut(Easing.quad);

function useTransitionContext() {
    const transition = useContext(SharedTransitionContext);
    if (!transition) throw new Error("La transizione richiede <SharedTransitionProvider>");
    return transition;
}

export function useSharedTransition() {
    const { start } = useTransitionContext();
    const imageRef = useRef<View>(null);
    const opacity = useSharedValue(1);
    const imageStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

    return {
        imageRef,
        imageStyle,
        startTransition: (source: ImageSource | null, open: () => void) => start(source, imageRef.current, opacity, open),
    };
}

export function useIsSharedTransitionActive() {
    return useContext(TransitionActiveContext);
}

export function useHeroTransition() {
    const { progress, onHeroLayout } = useTransitionContext();
    const style = useAnimatedStyle(() => ({
        opacity: interpolate(progress.value, [ARRIVAL, FADE_START], [0, 1], Extrapolation.CLAMP),
    }));
    return { style, onLayout: onHeroLayout };
}

export function SharedTransitionProvider({ children }: { children: ReactNode }) {
    const [transition, setTransition] = useState<Transition | null>(null);
    const pending = useRef(false);
    const heroReady = useRef<(() => void) | null>(null);
    const reduceMotion = useReducedMotion();
    const progress = useSharedValue(1);

    const finish = useCallback(() => {
        progress.value = 1;
        pending.current = false;
        setTransition(null);
    }, [progress]);

    const start = useCallback<StartTransition>((source, image, cardOpacity, open) => {
        if (pending.current) return;
        if (source == null || !image || reduceMotion) {
            open();
            return;
        }

        pending.current = true;
        image.measureInWindow((x, y, width, height) => {
            if (!(width > 0 && height > 0)) {
                pending.current = false;
                open();
                return;
            }
            progress.value = 0;
            setTransition({ source, from: { x, y, width, height }, width: Dimensions.get("window").width, cardOpacity, open });
        });
    }, [progress, reduceMotion]);

    const context = useMemo(() => ({ start, progress, onHeroLayout: () => heroReady.current?.() }), [start, progress]);

    return (
        <SharedTransitionContext.Provider value={context}>
            <TransitionActiveContext.Provider value={transition != null}>{children}</TransitionActiveContext.Provider>
            {transition && <TransitionImage transition={transition} progress={progress} heroReady={heroReady} onFinish={finish} />}
        </SharedTransitionContext.Provider>
    );
}

function TransitionImage({ transition, progress, heroReady, onFinish }: {
    transition: Transition;
    progress: SharedValue<number>;
    heroReady: RefObject<(() => void) | null>;
    onFinish: () => void;
}) {
    const { source, from, width, cardOpacity, open } = transition;
    const settled = useRef(false);
    const image = useRef({ ratio: 0, displayed: false });
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const imageRatio = useSharedValue(0);

    const skip = useCallback(() => {
        if (settled.current) return;
        settled.current = true;
        onFinish();
        open();
    }, [onFinish, open]);

    useEffect(() => {
        const timeout = setTimeout(skip, IMAGE_WAIT_MS);
        return () => {
            clearTimeout(timeout);
            if (timer.current != null) clearTimeout(timer.current);
            heroReady.current = null;
        };
    }, [heroReady, skip]);

    const openWhenImageIsReady = () => {
        const { ratio, displayed } = image.current;
        if (settled.current || !displayed || !(ratio > 0 && Number.isFinite(ratio))) return;
        settled.current = true;
        imageRatio.value = ratio;
        cardOpacity.value = 0;

        // Mantiene la copia sulla card fino al primo layout della schermata di dettaglio.
        const startFlight = () => {
            if (heroReady.current !== startFlight) return;
            heroReady.current = null;
            if (timer.current != null) clearTimeout(timer.current);
            cardOpacity.value = withDelay(CLEANUP_DELAY_MS, withTiming(1, { duration: 140 }));
            progress.value = withTiming(1, { duration: DURATION_MS, easing: Easing.linear });
            // Su iOS Worklets può abortire quando richiama JavaScript a fine animazione.
            timer.current = setTimeout(onFinish, CLEANUP_DELAY_MS);
        };
        heroReady.current = startFlight;
        timer.current = setTimeout(startFlight, HERO_LAYOUT_WAIT_MS);
        open();
    };

    const frame = useDerivedValue(() => {
        const movement = easeMovement(Math.min(progress.value / ARRIVAL, 1));
        return {
            remaining: 1 - movement,
            scaleX: interpolate(movement, [0, 1], [from.width / width, 1]),
            scaleY: interpolate(movement, [0, 1], [from.height / DETAIL_IMAGE_HEIGHT, 1]),
        };
    });

    const frameStyle = useAnimatedStyle(() => {
        const { remaining, scaleX, scaleY } = frame.value;
        const radius = 24 * remaining / scaleX;
        return {
            opacity: imageRatio.value ? interpolate(progress.value, [0, FADE_START, 1], [1, 1, 0]) : 0,
            borderTopLeftRadius: radius,
            borderTopRightRadius: radius,
            transform: [
                { translateX: (from.x + (from.width - width) / 2) * remaining },
                { translateY: (from.y + (from.height - DETAIL_IMAGE_HEIGHT) / 2) * remaining },
                { scaleX },
                { scaleY },
            ],
        };
    });

    const imageStyle = useAnimatedStyle(() => {
        const { scaleX, scaleY } = frame.value;
        const ratio = imageRatio.value || width / DETAIL_IMAGE_HEIGHT;
        const fittedHeight = Math.min(DETAIL_IMAGE_HEIGHT, width / ratio);
        const fittedWidth = fittedHeight * ratio;
        const coverScale = Math.max(width * scaleX / fittedWidth, DETAIL_IMAGE_HEIGHT * scaleY / fittedHeight);

        // Compensa la scala del ritaglio affinché la foto conservi le sue proporzioni.
        return {
            transform: [{ scaleX: coverScale / scaleX }, { scaleY: coverScale / scaleY }],
        };
    });

    return (
        <Animated.View pointerEvents="none" aria-hidden style={[styles.overlay, { width }, frameStyle]}>
            <Animated.View style={[StyleSheet.absoluteFill, imageStyle]}>
                <Image
                    source={source}
                    style={StyleSheet.absoluteFill}
                    contentFit="contain"
                    allowDownscaling={false}
                    onLoad={({ source: loaded }) => {
                        image.current.ratio = loaded.width / loaded.height;
                        openWhenImageIsReady();
                    }}
                    onDisplay={() => {
                        image.current.displayed = true;
                        openWhenImageIsReady();
                    }}
                    onError={skip}
                />
            </Animated.View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    overlay: { position: "absolute", top: 0, left: 0, height: DETAIL_IMAGE_HEIGHT, overflow: "hidden", zIndex: 1 },
});
