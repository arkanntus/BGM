import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: funciona no GitHub Pages sem saber o nome do repositório
export default defineConfig({ base: './', plugins: [react()] });
