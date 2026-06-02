import { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useLocalSearchParams, router } from 'expo-router';
import { api } from '../../src/services/api';

export default function PPTViewerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const webViewRef = useRef<WebView>(null);

  useEffect(() => {
    if (!id) return;
    loadPPT();
  }, [id]);

  const loadPPT = async () => {
    setLoading(true);
    setError(null);
    try {
      // Get PPT metadata first
      const metaRes = await api.get(`/ppts/${id}`);
      setTitle(metaRes.data.ppt?.title || 'PPT 课件');

      // Then get the stream/HTML content
      const streamRes = await fetch(
        `${api.defaults.baseURL}/ppts/${id}/stream`,
        {
          headers: {
            Authorization: `Bearer ${api.defaults.headers.common.Authorization}`,
          },
        },
      );
      const html = await streamRes.text();
      setHtmlContent(html);
    } catch (err: any) {
      setError('加载课件失败，请稍后再试');
    } finally {
      setLoading(false);
    }
  };

  // Inject touch-friendly navigation for mobile
  const injectedJS = `
    // Enable swipe to navigate
    document.addEventListener('touchstart', function(e) {
      window._touchStartX = e.touches[0].clientX;
    });
    document.addEventListener('touchend', function(e) {
      var dx = e.changedTouches[0].clientX - window._touchStartX;
      if (Math.abs(dx) > 50) {
        if (dx < 0) Reveal.next();
        else Reveal.prev();
      }
    });

    // Notify React Native of slide changes
    Reveal.on('slidechanged', function(event) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'slideChange',
        current: event.indexh,
        total: Reveal.getTotalSlides()
      }));
    });

    true;
  `;

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4A90D9" />
        <Text style={styles.loadingText}>加载课件中...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadPPT}>
          <Text style={styles.retryText}>重试</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!htmlContent) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>课件内容为空</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ html: htmlContent }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        scalesPageToFit
        injectedJavaScript={injectedJS}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'slideChange') {
              // Track analytics: slide viewed
            }
          } catch { /* ignore */ }
        }}
        onError={() => setError('课件加载出错')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  webview: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F7FA', padding: 32 },
  loadingText: { fontSize: 15, color: '#8E8E93', marginTop: 12 },
  errorIcon: { fontSize: 48, marginBottom: 12 },
  errorText: { fontSize: 15, color: '#8E8E93', textAlign: 'center' },
  retryButton: {
    marginTop: 16, paddingHorizontal: 24, paddingVertical: 10,
    backgroundColor: '#4A90D9', borderRadius: 8,
  },
  retryText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
});
