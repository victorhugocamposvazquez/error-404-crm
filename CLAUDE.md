# Instrucciones para Fable (Claude)

Lee y sigue siempre `AGENTS.md` en la raíz de este repositorio antes de hacer cambios.

Resumen rápido:
- Trabaja siempre en una rama propia (`feat/fable-<tema>`) partiendo de `main` actualizado.
- Respeta estrictamente el sistema de diseño de `AGENTS.md` §2: claro por defecto, tarjetas sobre fondo gris, letra grande y móvil igual que escritorio; colores solo con los tokens de `src/app/globals.css` (nunca hex fijos ni `bg-white`).
- Ejecuta `pnpm build` antes de hacer `push` para asegurar que compila sin errores.
