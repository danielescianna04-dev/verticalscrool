import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { GestureDetector, Gesture, GestureHandlerRootView } from 'react-native-gesture-handler';

const { height } = Dimensions.get('window');

const pages = [
  { id: 1, color: '#FF6B6B', title: 'Pagina 1' },
  { id: 2, color: '#4ECDC4', title: 'Pagina 2' },
  { id: 3, color: '#FFD93D', title: 'Pagina 3' },
  { id: 4, color: '#95E1D3', title: 'Pagina 4' },
  { id: 5, color: '#F38181', title: 'Pagina 5' },
];

export default function App() {
  const translateY = useSharedValue(0);
  const currentIndex = useSharedValue(0);
  const context = useSharedValue({ startY: 0 });

  const pan = Gesture.Pan()
    .onStart(() => {
      context.value = { startY: translateY.value };
    })
    .onUpdate((e) => {
      translateY.value = context.value.startY + e.translationY;
    })
    .onEnd((e) => {
      const shouldMoveToNext = e.translationY < -height / 4 && e.velocityY < -500;
      const shouldMoveToPrev = e.translationY > height / 4 && e.velocityY > 500;

      if (shouldMoveToNext && currentIndex.value < pages.length - 1) {
        currentIndex.value += 1;
      } else if (shouldMoveToPrev && currentIndex.value > 0) {
        currentIndex.value -= 1;
      }

      translateY.value = withSpring(0, {
        damping: 20,
        stiffness: 90,
      });
    });

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GestureDetector gesture={pan}>
        <View style={styles.container}>
          {pages.map((page, index) => {
            const animatedStyle = useAnimatedStyle(() => {
              const offset = index - currentIndex.value;
              const inputRange = [-1, 0, 1];

              const scale = interpolate(
                offset,
                inputRange,
                [0.85, 1, 0.85],
                Extrapolate.CLAMP
              );

              const translateYValue = interpolate(
                offset,
                inputRange,
                [-height, translateY.value, height],
                Extrapolate.CLAMP
              );

              const opacity = interpolate(
                Math.abs(offset),
                [0, 1, 2],
                [1, 0.6, 0],
                Extrapolate.CLAMP
              );

              return {
                transform: [
                  { translateY: translateYValue },
                  { scale },
                ],
                opacity,
                zIndex: pages.length - Math.abs(offset),
              };
            });

            return (
              <Animated.View
                key={page.id}
                style={[
                  styles.page,
                  { backgroundColor: page.color },
                  animatedStyle,
                ]}
              >
                <Text style={styles.text}>{page.title}</Text>
              </Animated.View>
            );
          })}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  page: {
    position: 'absolute',
    width: '100%',
    height: height,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 25,
  },
  text: {
    fontSize: 34,
    color: 'white',
    fontWeight: '700',
  },
});
