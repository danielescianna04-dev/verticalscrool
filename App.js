import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated, PanResponder } from 'react-native';

const { height, width } = Dimensions.get('window');
const SIDEBAR_WIDTH = 80;

const pages = [
  { id: 1, color: '#FF6B6B', title: 'Pagina 1' },
  { id: 2, color: '#4ECDC4', title: 'Pagina 2' },
  { id: 3, color: '#FFD93D', title: 'Pagina 3' },
  { id: 4, color: '#95E1D3', title: 'Pagina 4' },
  { id: 5, color: '#F38181', title: 'Pagina 5' },
];

export default function App() {
  const scrollY = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentIndexRef = useRef(0);
  const startScrollOffset = useRef(0);
  const actualScrollOffset = useRef(0);

  const trackpadPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt, gestureState) => {
        // Ferma qualsiasi animazione in corso e usa la posizione attuale
        // Questo permette swipe rapidi consecutivi
        startScrollOffset.current = actualScrollOffset.current;
      },
      onPanResponderMove: (evt, gestureState) => {
        const { dy } = gestureState;
        // Muovi le pagine in tempo reale seguendo il dito
        const newOffset = Math.max(
          0,
          Math.min((pages.length - 1) * height, startScrollOffset.current - dy)
        );

        // Aggiorna la posizione attuale in tempo reale
        actualScrollOffset.current = newOffset;

        if (flatListRef.current) {
          flatListRef.current.scrollToOffset({ offset: newOffset, animated: false });
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        const { dy, vy } = gestureState;
        const currentOffset = startScrollOffset.current - dy;

        // Calcola l'indice target basato sulla posizione e velocità
        let targetIndex = Math.round(currentOffset / height);

        // Usa la velocità per determinare la pagina target (più sensibile)
        if (Math.abs(vy) > 0.2) {
          // Se c'è velocità significativa, vai nella direzione dello swipe
          if (vy < 0) {
            // Swipe verso il basso = pagina successiva
            targetIndex = Math.ceil(currentOffset / height);
          } else {
            // Swipe verso l'alto = pagina precedente
            targetIndex = Math.floor(currentOffset / height);
          }
        }

        targetIndex = Math.max(0, Math.min(pages.length - 1, targetIndex));

        // Aggiorna i ref immediatamente
        currentIndexRef.current = targetIndex;
        setCurrentIndex(targetIndex);
        actualScrollOffset.current = targetIndex * height;

        // Usa scrollTo invece di scrollToIndex per animazioni più fluide
        // ScrollTo con decay simula meglio il comportamento iOS
        if (flatListRef.current) {
          const scrollResponder = flatListRef.current.getScrollResponder();
          if (scrollResponder && scrollResponder.scrollTo) {
            scrollResponder.scrollTo({
              y: targetIndex * height,
              animated: true,
            });
          } else {
            flatListRef.current.scrollToOffset({
              offset: targetIndex * height,
              animated: true
            });
          }
        }
      },
    })
  ).current;

  const renderItem = ({ item, index }) => {
    const inputRange = [
      (index - 0.5) * height,
      index * height,
      (index + 0.5) * height,
    ];

    const scale = scrollY.interpolate({
      inputRange,
      outputRange: [0.95, 1, 0.95],
      extrapolate: 'clamp',
    });

    const borderRadius = scrollY.interpolate({
      inputRange,
      outputRange: [25, 0, 25],
      extrapolate: 'clamp',
    });

    return (
      <View style={styles.cardContainer}>
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: item.color,
              transform: [{ scale }],
              borderRadius,
            },
          ]}
        >
          <Text style={styles.text}>{item.title}</Text>
          <Text style={styles.subtitle}>Usa il trackpad sulla sinistra</Text>
        </Animated.View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Sidebar con trackpad */}
      <View style={styles.sidebar}>
        <View
          style={styles.trackpad}
          {...trackpadPanResponder.panHandlers}
        >
          <View style={styles.trackpadIndicator} />
        </View>
      </View>

      {/* Contenuto principale */}
      <View style={styles.content}>
        <Animated.FlatList
          ref={flatListRef}
          data={pages}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={height}
          snapToAlignment="start"
          decelerationRate="fast"
          bounces={false}
          scrollEnabled={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
          onMomentumScrollEnd={(event) => {
            const offset = event.nativeEvent.contentOffset.y;
            const index = Math.round(offset / height);
            actualScrollOffset.current = offset;
            currentIndexRef.current = index;
            setCurrentIndex(index);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#000',
  },
  sidebar: {
    width: SIDEBAR_WIDTH,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  trackpad: {
    width: 50,
    height: height * 0.6,
    backgroundColor: '#2a2a2a',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#3a3a3a',
  },
  trackpadIndicator: {
    width: 30,
    height: 4,
    backgroundColor: '#666',
    borderRadius: 2,
  },
  content: {
    flex: 1,
  },
  cardContainer: {
    height: height,
    width: width - SIDEBAR_WIDTH,
  },
  card: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 48,
    color: 'white',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
});
