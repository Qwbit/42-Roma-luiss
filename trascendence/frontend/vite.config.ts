import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  // Base public path
  base: '/',

  // Build configuration
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: false, // Keep console logs for debugging
        drop_debugger: true
      }
    },
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html')
      },
      output: {
        manualChunks: {
          vendor: ['typescript'],
          game: [
            './src/game/engine.ts',
            './src/game/physics.ts',
            './src/game/input.ts'
          ],
          services: [
            './src/services/api.ts',
            './src/services/websocket.ts'
          ]
        }
      }
    },
    // Chunk size warning limit
    chunkSizeWarningLimit: 1000
  },

  // Development server configuration
  server: {
    port: 3000,
    host: '0.0.0.0',
    strictPort: true,
    cors: true,
    proxy: {
      '/api': {
        target: 'https://localhost',
        changeOrigin: true,
        secure: false, // For self-signed certificates in development
        rewrite: (path) => path
      },
      '/ws': {
        target: 'wss://localhost',
        ws: true,
        changeOrigin: true,
        secure: false
      }
    }
  },

  // Preview server configuration
  preview: {
    port: 3000,
    host: '0.0.0.0',
    strictPort: true,
    cors: true
  },

  // CSS configuration
  css: {
    devSourcemap: true,
    preprocessorOptions: {
      css: {
        charset: false
      }
    }
  },

  // Asset handling
  assetsInclude: ['**/*.svg', '**/*.png', '**/*.jpg', '**/*.jpeg', '**/*.gif'],

  // Define global constants
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '1.0.0'),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development')
  },

  // Environment variables
  envPrefix: 'VITE_',

  // Plugin configuration
  plugins: [
    {
      name: 'resolve-js-to-ts',
      resolveId(id, importer) {
        if (id.endsWith('.js') && importer) {
          const tsPath = id.replace(/\.js$/, '.ts');
          return this.resolve(tsPath, importer, { skipSelf: true });
        }
      }
    }
  ],

  // Resolve configuration
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@components': resolve(__dirname, 'src/components'),
      '@views': resolve(__dirname, 'src/views'),
      '@services': resolve(__dirname, 'src/services'),
      '@store': resolve(__dirname, 'src/store'),
      '@utils': resolve(__dirname, 'src/utils'),
      '@game': resolve(__dirname, 'src/game'),
      '@styles': resolve(__dirname, 'src/styles')
    },
    extensions: ['.ts', '.js', '.json']
  },

  // Optimization
  optimizeDeps: {
    include: ['typescript'],
    exclude: []
  },

  // ESBuild configuration
  esbuild: {
    target: 'es2020',
    format: 'esm',
    platform: 'browser',
    sourcemap: true,
    minify: false // Let Terser handle minification
  },

  // Worker configuration
  worker: {
    format: 'es'
  }
});
