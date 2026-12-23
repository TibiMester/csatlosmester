import { defineConfig } from 'vite';

export default defineConfig({
  // Relatív útvonalak: így a játék GitHub Pagesen, almappából is működik.
  base: './',
  // A helyi hálózaton (wifin) is elérhető, hogy telefonról ki lehessen próbálni.
  server: { host: true },
  preview: { host: true },
});
