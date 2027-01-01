import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, ScrollViewProps, StyleSheet } from 'react-native';

type SheetScrollViewProps = ScrollViewProps & {
  /** Debe ser el mismo `visible` del Modal padre. */
  visible: boolean;
  /** Retraso de montaje en ms (workaround RN 0.76 Android con Modal). */
  mountDelay?: number;
};

/**
 * ScrollView para hojas dentro de un Modal de React Native.
 *
 * En RN 0.76 con arquitectura antigua en Android, un ScrollView montado junto
 * con el Modal no calcula bien su altura desplazable hasta que algo lo vuelve
 * a renderizar (bug conocido: ScrollView as child of Modal no longer scrollable
 * on first mount, #48822). Montarlo tras un pequeño retraso y de nuevo en cada
 * apertura evita que el desplazamiento quede bloqueado.
 */
export function SheetScrollView({
  visible,
  mountDelay = 80,
  style,
  children,
  ...rest
}: SheetScrollViewProps) {
  const [ready, setReady] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (!visible) {
      setReady(false);
      return;
    }
    const timer = setTimeout(() => setReady(true), mountDelay);
    return () => clearTimeout(timer);
  }, [visible, mountDelay]);

  useEffect(() => {
    if (!ready) return;
    // Garantiza que cada apertura empiece arriba una vez montado el scroll.
    const raf = requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    });
    return () => cancelAnimationFrame(raf);
  }, [ready]);

  if (!ready) return null;

  return (
    <ScrollView ref={scrollRef} style={[styles.sheetScroll, style]} {...rest}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheetScroll: {
    flexShrink: 1,
  },
});
